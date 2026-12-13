import { useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  CheckSquare,
  GraduationCap,
  Image as ImageIcon,
  Loader2,
  Square,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  GUEST_CATEGORY_OPTIONS,
  GuestCategory,
  normalizeIndonesianPhone,
} from '../../lib/guestBook';
import { compressAdminImage } from '../../lib/imageProcessor';

interface ScannedGuestRow {
  tempId: string;
  selected: boolean;
  nama: string;
  whatsapp: string;
}

interface GuestPhotoScannerCardProps {
  onImportBatch: (
    rows: Array<{ nama: string; whatsapp: string }>,
    category: GuestCategory
  ) => Promise<number>;
}

export function GuestPhotoScannerCard({
  onImportBatch,
}: GuestPhotoScannerCardProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scannedRows, setScannedRows] = useState<ScannedGuestRow[]>([]);
  const [targetCategory, setTargetCategory] =
    useState<GuestCategory>('personal');
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState('');

  const handlePhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsScanning(true);
    setScanError('');
    setImportSuccess('');
    setScannedRows([]);

    try {
      const { dataUrl } = await compressAdminImage(file, 1800, 0.88);
      const response = await fetch('/api/guests/scan-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: 'image/jpeg',
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        guests?: Array<{ nama?: string; whatsapp?: string }>;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          payload.error ||
            'Gagal membaca foto daftar nama. Silakan coba foto ulang dengan cahaya lebih terang.'
        );
      }

      const rawList = Array.isArray(payload.guests) ? payload.guests : [];
      if (rawList.length === 0) {
        setScanError(
          'Tidak ditemukan nama tamu yang jelas di foto tersebut. Pastikan tulisan terlihat rapi dan tidak buram.'
        );
        return;
      }

      const mapped: ScannedGuestRow[] = rawList.map((item, idx) => ({
        tempId: `scan-${Date.now()}-${idx}`,
        selected: true,
        nama: typeof item.nama === 'string' ? item.nama : '',
        whatsapp:
          typeof item.whatsapp === 'string'
            ? normalizeIndonesianPhone(item.whatsapp)
            : '',
      }));

      setScannedRows(mapped);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'Terjadi gangguan saat membaca foto daftar nama.'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const selectedRows = scannedRows.filter(
    (row) => row.selected && row.nama.trim().length > 0
  );
  const allSelected =
    scannedRows.length > 0 && scannedRows.every((row) => row.selected);

  const handleToggleAll = () => {
    const nextVal = !allSelected;
    setScannedRows((prev) => prev.map((r) => ({ ...r, selected: nextVal })));
  };

  const handleConfirmImport = async () => {
    if (selectedRows.length === 0 || isImporting) return;
    setIsImporting(true);
    setScanError('');
    setImportSuccess('');

    try {
      const importedCount = await onImportBatch(
        selectedRows.map((row) => ({
          nama: row.nama.trim(),
          whatsapp: row.whatsapp ? normalizeIndonesianPhone(row.whatsapp) : '',
        })),
        targetCategory
      );
      setScannedRows([]);
      setImportSuccess(
        `${importedCount} nama tamu berhasil dimasukkan ke daftar dan siap dikirim!`
      );
      window.setTimeout(() => setImportSuccess(''), 4500);
    } catch (err) {
      setScanError(
        err instanceof Error && err.message === 'offline'
          ? 'Tidak ada koneksi internet. Sambungkan internet sebelum menyimpan.'
          : 'Sebagian data gagal disimpan. Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setIsImporting(false);
    }
  };

  const isBusy = isScanning || isImporting;

  return (
    <section className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
          <Camera className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="font-playfair text-[19px] font-bold text-[#241412] leading-snug">
            Scan Buku / Foto Daftar Nama
          </h2>
          <p className="text-[13px] text-[#705e56] mt-0.5 leading-relaxed">
            Potret buku catatan atau pilih foto daftar nama dari galeri HP agar terbaca otomatis sekaligus.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2.5">
        <label
          htmlFor="guest-scan-camera-input"
          className={`min-h-[52px] px-3.5 py-3 rounded-xl font-bold text-[13.5px] sm:text-[14px] flex items-center justify-center gap-2 border transition-all shadow-sm ${
            isBusy
              ? 'bg-[#f5eee6] text-[#68131d]/60 border-[#d6c2b0] pointer-events-none'
              : 'bg-[#68131d] hover:bg-[#7d1824] active:scale-[0.99] text-white border-[#68131d] cursor-pointer'
          }`}
        >
          <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">Buka Kamera</span>
        </label>
        <input
          id="guest-scan-camera-input"
          type="file"
          accept="image/*"
          capture="environment"
          disabled={isBusy}
          onChange={handlePhotoSelected}
          className="sr-only"
        />

        <label
          htmlFor="guest-scan-gallery-input"
          className={`min-h-[52px] px-3.5 py-3 rounded-xl font-bold text-[13.5px] sm:text-[14px] flex items-center justify-center gap-2 border transition-all shadow-sm ${
            isBusy
              ? 'bg-[#f5eee6] text-[#68131d]/60 border-[#d6c2b0] pointer-events-none'
              : 'bg-[#fbf7f0] hover:bg-[#f4ece0] active:scale-[0.99] text-[#68131d] border-[#d9b8aa] cursor-pointer'
          }`}
        >
          <ImageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">Pilih dari Galeri</span>
        </label>
        <input
          id="guest-scan-gallery-input"
          type="file"
          accept="image/*"
          disabled={isBusy}
          onChange={handlePhotoSelected}
          className="sr-only"
        />
      </div>

      {isScanning && (
        <div
          role="status"
          className="rounded-xl bg-[#fef9ec] border border-[#f2dca0] text-[#7a5813] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
        >
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span>Sedang membaca daftar nama...</span>
        </div>
      )}

      {scanError && (
        <div
          role="alert"
          className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[13px] font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{scanError}</span>
        </div>
      )}

      {importSuccess && (
        <div
          role="status"
          className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{importSuccess}</span>
        </div>
      )}

      {/* PRATINJAU HASIL SCAN YANG BISA DICENTANG & DIEDIT RINGAN */}
      {scannedRows.length > 0 && (
        <div className="rounded-2xl bg-[#fcfaf7] border border-[#e3d4c1] p-3.5 sm:p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[14.5px] font-bold text-[#241412]">
                Ditemukan {scannedRows.length} Nama Tamu
              </p>
              <p className="text-[12px] text-[#705e56]">
                Periksa, edit seperlunya, lalu pilih kategori sebelum dimasukkan ke daftar
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggleAll}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-[#dfd4c7] text-[12px] font-semibold text-[#3f2c27] inline-flex items-center gap-1.5 hover:bg-[#f4ede4] cursor-pointer"
            >
              {allSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-[#68131d]" aria-hidden="true" />
              ) : (
                <Square className="w-3.5 h-3.5 text-[#8a776e]" aria-hidden="true" />
              )}
              <span>{allSelected ? 'Batal Pilih Semua' : 'Pilih Semua'}</span>
            </button>
          </div>

          {/* Pilih Kategori Tujuan Batch */}
          <div>
            <span className="block text-[12px] font-bold text-[#5e4b45] mb-1.5">
              Masukkan ke Kategori:
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {GUEST_CATEGORY_OPTIONS.map((cat) => {
                const isSelected = targetCategory === cat.id;
                const CatIcon =
                  cat.id === 'keluarga'
                    ? Users
                    : cat.id === 'alumni'
                    ? GraduationCap
                    : User;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTargetCategory(cat.id)}
                    className={`min-h-[40px] px-2 py-1.5 rounded-xl text-[12px] font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#68131d] text-white border-[#68131d]'
                        : 'bg-white text-[#4d3732] border-[#dfd5ca] hover:bg-[#f5eee4]'
                    }`}
                  >
                    <CatIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daftar Baris Hasil Scan */}
          <div className="max-h-[320px] overflow-y-auto space-y-2 pr-1">
            {scannedRows.map((row, idx) => (
              <div
                key={row.tempId}
                className={`rounded-xl border p-2.5 flex items-start gap-2.5 transition-colors ${
                  row.selected
                    ? 'bg-white border-[#dfd4c7]'
                    : 'bg-[#f5f1eb] border-[#ebe3d8] opacity-65'
                }`}
              >
                <input
                  type="checkbox"
                  checked={row.selected}
                  aria-label={`Pilih tamu ${row.nama || idx + 1}`}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setScannedRows((prev) =>
                      prev.map((item) =>
                        item.tempId === row.tempId
                          ? { ...item, selected: checked }
                          : item
                      )
                    );
                  }}
                  className="mt-2.5 w-4 h-4 accent-[#68131d] shrink-0 cursor-pointer"
                />

                <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={row.nama}
                    aria-label={`Nama tamu baris ${idx + 1}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScannedRows((prev) =>
                        prev.map((item) =>
                          item.tempId === row.tempId
                            ? { ...item, nama: val }
                            : item
                        )
                      );
                    }}
                    placeholder="Nama tamu"
                    className="w-full min-h-[38px] rounded-lg bg-[#fcfaf7] border border-[#e3d7c9] px-2.5 py-1 text-[13px] font-semibold text-[#241412] focus:outline-none focus:bg-white focus:border-[#68131d]"
                  />

                  <input
                    type="tel"
                    inputMode="tel"
                    value={row.whatsapp}
                    aria-label={`Nomor WhatsApp tamu baris ${idx + 1}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScannedRows((prev) =>
                        prev.map((item) =>
                          item.tempId === row.tempId
                            ? { ...item, whatsapp: val }
                            : item
                        )
                      );
                    }}
                    onBlur={() => {
                      if (row.whatsapp.trim()) {
                        const norm = normalizeIndonesianPhone(row.whatsapp);
                        setScannedRows((prev) =>
                          prev.map((item) =>
                            item.tempId === row.tempId
                              ? { ...item, whatsapp: norm }
                              : item
                          )
                        );
                      }
                    }}
                    placeholder="Nomor WA (opsional)"
                    className="w-full min-h-[38px] rounded-lg bg-[#fcfaf7] border border-[#e3d7c9] px-2.5 py-1 text-[13px] text-[#3f2c27] placeholder:text-[#aba099] focus:outline-none focus:bg-white focus:border-[#68131d]"
                  />
                </div>

                <button
                  type="button"
                  aria-label="Hapus baris hasil scan"
                  onClick={() =>
                    setScannedRows((prev) =>
                      prev.filter((item) => item.tempId !== row.tempId)
                    )
                  }
                  className="mt-1.5 w-8 h-8 rounded-lg text-[#9b1c1c] hover:bg-[#fef2f2] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={isImporting}
              onClick={() => setScannedRows([])}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#dfd4c7] bg-white hover:bg-[#f4ede4] text-[#4d3732] text-[13px] font-semibold cursor-pointer"
            >
              Tutup Pratinjau
            </button>

            <button
              type="button"
              disabled={selectedRows.length === 0 || isImporting}
              onClick={() => void handleConfirmImport()}
              className="flex-1 min-w-[210px] min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0c6b3b] hover:bg-[#09552e] disabled:opacity-60 text-white text-[13.5px] font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Menyimpan {selectedRows.length} Tamu...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Masukkan Semua ke Daftar Tamu ({selectedRows.length})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
