// Hanya dipakai bila admin mengunggah gambar rumah adat sendiri.
// Ornamen bawaan sudah berupa WebP transparan sehingga tidak perlu diproses di HP tamu.
const MAX_DIMENSION = 1280;
const processedUrlCache = new Map<string, Promise<string>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar rumah adat.'));
    img.src = src;
  });
}

function removeWhiteBackgroundAndCropToBlobUrl(
  img: HTMLImageElement
): Promise<string> {
  return new Promise((resolve, reject) => {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      reject(new Error('Canvas 2D tidak tersedia'));
      return;
    }

    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Deteksi apakah gambar PNG sudah memiliki latar belakang transparan asli
    let existingTransparentCount = 0;
    const totalPixels = width * height;
    for (let idx = 0; idx < totalPixels; idx++) {
      if (data[idx * 4 + 3] < 24) existingTransparentCount++;
    }
    const alreadyTransparent = existingTransparentCount > totalPixels * 0.08;

    if (!alreadyTransparent) {
      const total = totalPixels;
      // 0 = objek padat, 1 = latar belakang terhapus
      const bgMask = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const enqueue = (idx: number) => {
        if (bgMask[idx] === 0) {
          bgMask[idx] = 1;
          queue[tail++] = idx;
        }
      };

      const isOuterWhite = (idx: number) => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
        const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;

        return minC >= 224 && maxC - minC <= 24;
      };

      const isNeutralPureWhiteSeed = (idx: number) => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
        const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;

        return minC >= 242 && maxC - minC <= 11 && Math.abs(r - b) <= 9;
      };

      const isInnerPocketWhite = (idx: number) => {
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
        const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;

        return minC >= 228 && maxC - minC <= 17 && r - b <= 12;
      };

      // Tahap 1: Seed BFS dari seluruh 4 sisi luar gambar
      for (let x = 0; x < width; x++) {
        const topIdx = x;
        const botIdx = (height - 1) * width + x;
        if (isOuterWhite(topIdx)) enqueue(topIdx);
        if (isOuterWhite(botIdx)) enqueue(botIdx);
      }
      for (let y = 1; y < height - 1; y++) {
        const leftIdx = y * width;
        const rightIdx = y * width + (width - 1);
        if (isOuterWhite(leftIdx)) enqueue(leftIdx);
        if (isOuterWhite(rightIdx)) enqueue(rightIdx);
      }

      while (head < tail) {
        const idx = queue[head++];
        const x = idx % width;
        const y = (idx - x) / width;

        if (x > 0 && bgMask[idx - 1] === 0 && isOuterWhite(idx - 1)) enqueue(idx - 1);
        if (x < width - 1 && bgMask[idx + 1] === 0 && isOuterWhite(idx + 1)) enqueue(idx + 1);
        if (y > 0 && bgMask[idx - width] === 0 && isOuterWhite(idx - width)) enqueue(idx - width);
        if (y < height - 1 && bgMask[idx + width] === 0 && isOuterWhite(idx + width)) enqueue(idx + width);
      }

      // Tahap 2: Seed BFS untuk rongga tertutup (kolong tiang rumah, sela daun bambu & ranting)
      head = 0;
      tail = 0;
      for (let idx = 0; idx < total; idx++) {
        if (bgMask[idx] === 0 && isNeutralPureWhiteSeed(idx)) {
          enqueue(idx);
        }
      }
      while (head < tail) {
        const idx = queue[head++];
        const x = idx % width;
        const y = (idx - x) / width;

        if (x > 0 && bgMask[idx - 1] === 0 && isInnerPocketWhite(idx - 1)) enqueue(idx - 1);
        if (x < width - 1 && bgMask[idx + 1] === 0 && isInnerPocketWhite(idx + 1)) enqueue(idx + 1);
        if (y > 0 && bgMask[idx - width] === 0 && isInnerPocketWhite(idx - width)) enqueue(idx - width);
        if (y < height - 1 && bgMask[idx + width] === 0 && isInnerPocketWhite(idx + width)) enqueue(idx + width);
      }

      // Terapkan transparansi penuh pada latar belakang
      for (let idx = 0; idx < total; idx++) {
        if (bgMask[idx] === 1) {
          data[idx * 4 + 3] = 0;
        }
      }

      // Tahap 3: Haluskan pinggiran & hapus halo putih 1-2px
      const maxEdgeChroma = 30;
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          if (bgMask[idx] === 1) continue;

          let transparentNeighbors = 0;
          if (bgMask[idx - 1] === 1) transparentNeighbors++;
          if (bgMask[idx + 1] === 1) transparentNeighbors++;
          if (bgMask[idx - width] === 1) transparentNeighbors++;
          if (bgMask[idx + width] === 1) transparentNeighbors++;

          if (transparentNeighbors > 0) {
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const avg = (r + g + b) / 3;
            const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
            const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
            const chroma = maxC - minC;

            if (avg >= 178 && chroma <= maxEdgeChroma) {
              const factor = Math.max(0.08, Math.min(0.9, (244 - avg) / 68));
              data[p + 3] = Math.round(255 * factor);
              data[p] = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - factor)) / factor)));
              data[p + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - factor)) / factor)));
              data[p + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - factor)) / factor)));
            } else if (transparentNeighbors >= 2) {
              data[p + 3] = 228;
            }
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Tahap 4: Auto-crop bounding box agar area transparan kosong di pinggir dipotong pas ke bentuk objek
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        const alpha = data[(rowOffset + x) * 4 + 3];
        if (alpha > 14) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    // Jika objek terdeteksi valid, potong kanvas tepat sesuai bounding box objek
    let outputCanvas = canvas;
    if (maxX >= minX && maxY >= minY) {
      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const croppedCanvas = document.createElement('canvas');
      croppedCanvas.width = cropW;
      croppedCanvas.height = cropH;
      const croppedCtx = croppedCanvas.getContext('2d');
      if (croppedCtx) {
        croppedCtx.drawImage(
          canvas,
          minX,
          minY,
          cropW,
          cropH,
          0,
          0,
          cropW,
          cropH
        );
        outputCanvas = croppedCanvas;
      }
    }

    // Encoding WebP transparan jauh lebih cepat (~10x) dibanding PNG dengan dukungan penuh di iOS/Android/Desktop
    outputCanvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
          return;
        }
        outputCanvas.toBlob(
          (pngBlob) => {
            if (!pngBlob) {
              reject(new Error('Gagal menghasilkan gambar transparan'));
              return;
            }
            resolve(URL.createObjectURL(pngBlob));
          },
          'image/png'
        );
      },
      'image/webp',
      0.92
    );
  });
}

/** Menghapus latar putih gambar unggahan lalu memotong pas ke bentuk objek (sekali per gambar). */
export function getCutoutUrl(src: string): Promise<string> {
  const cached = processedUrlCache.get(src);
  if (cached) return cached;
  const task = loadImage(src).then(removeWhiteBackgroundAndCropToBlobUrl);
  processedUrlCache.set(src, task);
  task.catch(() => processedUrlCache.delete(src));
  return task;
}
