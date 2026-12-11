import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  Palette,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { type WeddingData } from '../../data/weddingData';
import {
  DEFAULT_LUXURY_THEME,
  LUXURY_THEME_PRESETS,
  buildThemeBackgroundGradient,
  buildThemeCssVariables,
  enforceDarkLuminance,
  getRelativeLuminance,
  harmonizeSurfaceColors,
  type LuxuryThemeConfig,
  type LuxuryThemePreset,
  type ThemeGradientAngle,
} from '../../utils/luxuryThemeEngine';

interface AdminLuxuryThemeTabProps {
  draft: WeddingData;
  onChange: (updater: (prev: WeddingData) => WeddingData) => void;
  onSaveTheme: (themeToSave: LuxuryThemeConfig) => Promise<void>;
  onResetTheme: () => Promise<void>;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

const ANGLE_OPTIONS: { value: ThemeGradientAngle; label: string; desc: string }[] = [
  { value: '135deg', label: 'Diagonal Mewah', desc: '135° serong lembut' },
  { value: '180deg', label: 'Atas ke Bawah', desc: '180° vertikal klasik' },
  { value: 'radial', label: 'Cahaya Tengah', desc: 'Pendar mewah dari tengah' },
];

export function AdminLuxuryThemeTab({
  draft,
  onChange,
  onSaveTheme,
  onResetTheme,
  onNotify,
}: AdminLuxuryThemeTabProps) {
  const theme = draft.themeConfig || DEFAULT_LUXURY_THEME;
  const [guardrailNotice, setGuardrailNotice] = useState<string | null>(null);
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const previewCssVars = useMemo(
    () => buildThemeCssVariables(theme) as React.CSSProperties,
    [theme]
  );

  const activePresetMeta = LUXURY_THEME_PRESETS.find((p) => p.id === theme.presetId);

  const handleSelectPreset = (preset: LuxuryThemePreset) => {
    setGuardrailNotice(null);
    onChange((prev) => ({
      ...prev,
      luxuryTheme: preset.id,
      themeConfig: { ...preset.theme },
    }));
    onNotify(
      `Tema "${preset.name}" dipilih. Tekan "Simpan Tema Warna Permanen" agar langsung aktif untuk semua tamu.`
    );
  };

  const handleCustomBgChange = (
    field: 'bgDeep' | 'bgMid' | 'bgLight',
    rawHex: string
  ) => {
    const maxLum = field === 'bgDeep' ? 0.1 : field === 'bgMid' ? 0.14 : 0.16;
    const checked = enforceDarkLuminance(rawHex, maxLum);

    if (checked.wasClamped) {
      setGuardrailNotice(
        'Warna latar yang dipilih terlalu terang untuk tulisan putih/emas, sehingga otomatis dipergelap agar tetap tajam dan mudah dibaca di semua layar HP.'
      );
    } else {
      setGuardrailNotice(null);
    }

    onChange((prev) => {
      const current = prev.themeConfig || DEFAULT_LUXURY_THEME;
      const nextBgDeep = field === 'bgDeep' ? checked.hex : current.bgDeep;
      const nextBgMid = field === 'bgMid' ? checked.hex : current.bgMid;
      const nextBgLight = field === 'bgLight' ? checked.hex : current.bgLight;
      const harmonized = harmonizeSurfaceColors(nextBgDeep, current.accent2);

      return {
        ...prev,
        luxuryTheme: 'custom',
        themeConfig: {
          ...current,
          presetId: 'custom',
          bgDeep: nextBgDeep,
          bgMid: nextBgMid,
          bgLight: nextBgLight,
          ...harmonized,
        },
      };
    });
  };

  const handleCustomAccentChange = (
    field: 'accent1' | 'accent2',
    rawHex: string
  ) => {
    setGuardrailNotice(null);
    onChange((prev) => {
      const current = prev.themeConfig || DEFAULT_LUXURY_THEME;
      const nextAccent1 = field === 'accent1' ? rawHex.toUpperCase() : current.accent1;
      const nextAccent2 = field === 'accent2' ? rawHex.toUpperCase() : current.accent2;
      const harmonized = harmonizeSurfaceColors(current.bgDeep, nextAccent2);

      return {
        ...prev,
        luxuryTheme: 'custom',
        themeConfig: {
          ...current,
          presetId: 'custom',
          accent1: nextAccent1,
          accent2: nextAccent2,
          ...harmonized,
        },
      };
    });
  };

  const handleAngleChange = (angle: ThemeGradientAngle) => {
    onChange((prev) => {
      const current = prev.themeConfig || DEFAULT_LUXURY_THEME;
      return {
        ...prev,
        themeConfig: {
          ...current,
          gradientAngle: angle,
        },
      };
    });
  };

  const handleClickSave = async () => {
    if (isSavingTheme) return;
    setIsSavingTheme(true);
    try {
      await onSaveTheme(theme);
    } finally {
      setIsSavingTheme(false);
    }
  };

  const handleClickReset = async () => {
    if (isResetting) return;
    setIsResetting(true);
    setGuardrailNotice(null);
    try {
      await onResetTheme();
    } finally {
      setIsResetting(false);
    }
  };

  const maxBgLum = Math.max(
    getRelativeLuminance(theme.bgDeep),
    getRelativeLuminance(theme.bgMid),
    getRelativeLuminance(theme.bgLight)
  );

  return (
    <div className="space-y-6">
      {/* LANGKAH 1: LIVE PREVIEW MULTI-ELEMEN */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#154837] border border-[#C9A24B]/55 flex items-center justify-center shrink-0">
              <Palette className="w-5 h-5 text-[#E7C97E]" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#154837] border border-[#C9A24B]/40 text-[11px] font-bold text-[#E7C97E]">
                Pengatur Warna Seluruh Website
              </span>
              <h2 className="font-serif text-xl font-semibold text-[#F7F3EA]">
                Tema Degradasi Mewah (Ubah 100% Tampilan)
              </h2>
              <p className="text-sm text-[#F7F3EA]/80 leading-relaxed">
                Satu kali pilih warna di sini, seluruh halaman undangan—dari sampul depan,
                bingkai, tombol, kartu acara, amplop digital, hingga tombol musik—langsung
                berubah serasi tanpa sisa warna lama.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Live Multi-Element Preview Using Exact CSS Custom Properties */}
        <div
          style={{
            ...previewCssVars,
            background: buildThemeBackgroundGradient(theme),
            borderColor: 'var(--theme-accent-1)',
            color: 'var(--theme-text-light)',
          }}
          className="rounded-2xl border-2 p-5 sm:p-6 space-y-5 shadow-2xl transition-all duration-300 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-xl border"
            style={{ borderColor: 'rgba(var(--theme-accent-2-rgb), 0.32)' }}
          />

          <div className="relative z-10 text-center space-y-2">
            <p
              className="text-[11px] font-bold uppercase tracking-[0.22em]"
              style={{ color: 'var(--theme-accent-2)' }}
            >
              Pratinjau Langsung · {activePresetMeta ? activePresetMeta.name : 'Racikan Warna Sendiri'}
            </p>
            <h3
              className="font-script text-4xl leading-tight"
              style={{ color: 'var(--theme-text-light)' }}
            >
              {draft.coupleShort || 'Akram & Anni'}
            </h3>
            <p
              className="font-display text-xs tracking-[0.2em] uppercase"
              style={{ color: 'var(--theme-accent-2)' }}
            >
              {draft.weddingDateDisplay || 'Senin, 19 April 2027'}
            </p>
          </div>

          {/* Preview Row: Countdown + Mini Event Card + Cover Button */}
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3.5 items-center">
            {/* Mini Countdown & Cover Button */}
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-1.5">
                {['12', '08', '45', '30'].map((val, i) => (
                  <div
                    key={i}
                    className="rounded-lg border py-2 text-center"
                    style={{
                      backgroundColor: 'rgba(var(--theme-bg-deep-rgb), 0.9)',
                      borderColor: 'rgba(var(--theme-accent-1-rgb), 0.8)',
                    }}
                  >
                    <p
                      className="font-serif text-base font-bold leading-none tabular-nums"
                      style={{ color: 'var(--theme-text-light)' }}
                    >
                      {val}
                    </p>
                    <p
                      className="text-[10px] mt-1 font-semibold"
                      style={{ color: 'var(--theme-accent-2)' }}
                    >
                      {['Hari', 'Jam', 'Menit', 'Detik'][i]}
                    </p>
                  </div>
                ))}
              </div>

              <div
                className="w-full py-2.5 px-4 rounded-full border text-center text-xs font-semibold inline-flex items-center justify-center gap-2"
                style={{
                  background: 'var(--theme-cta-gradient)',
                  borderColor: 'var(--theme-accent-2)',
                  color: 'var(--theme-text-light)',
                }}
              >
                <Mail className="w-3.5 h-3.5" style={{ color: 'var(--theme-accent-2)' }} />
                <span>{draft.coverOpenButtonText || 'Buka Undangan'}</span>
              </div>
            </div>

            {/* Mini Surface Card (Event / Gift Preview) */}
            <div
              className="rounded-xl border p-3.5 text-center space-y-1.5 shadow-lg"
              style={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-accent-1)',
                color: 'var(--theme-surface-text)',
              }}
            >
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--theme-bg-light)' }}
              >
                <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--theme-accent-1)' }} />
                <span>Contoh Kartu Acara</span>
              </div>
              <p
                className="font-serif text-lg font-bold leading-tight"
                style={{ color: 'var(--theme-bg-mid)' }}
              >
                Akad Nikah &amp; Resepsi
              </p>
              <p className="text-xs opacity-85">
                Tulisan di dalam kartu otomatis serasi dan kontras tinggi.
              </p>
            </div>
          </div>
        </div>

        {/* Dedicated Save & Reset Theme Action Row */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={isSavingTheme}
            onClick={handleClickSave}
            className="flex-1 min-w-[220px] min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#C9A24B] via-[#E7C97E] to-[#C9A24B] hover:brightness-105 disabled:opacity-60 text-[#0A2E23] text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
          >
            {isSavingTheme ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan Tema Warna...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Simpan Tema Warna Permanen</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isResetting}
            onClick={handleClickReset}
            className="min-h-[50px] px-5 py-3 rounded-xl bg-[#08221A] hover:bg-[#134233] border border-[#C9A24B]/45 text-[#E7C97E] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {isResetting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            <span>Kembalikan Warna Awal</span>
          </button>
        </div>
      </section>

      {/* LANGKAH 2: 6 PILIHAN WARNA MEWAH SIAP PAKAI */}
      <section className="space-y-3">
        <div className="px-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
            Langkah 1 · Pilih Salah Satu dari 6 Paket Warna Mewah
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {LUXURY_THEME_PRESETS.map((preset) => {
            const isSelected = theme.presetId === preset.id;
            const t = preset.theme;
            return (
              <div
                key={preset.id}
                className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-4 transition-all ${
                  isSelected
                    ? 'bg-[#124232] border-[#E7C97E] shadow-[0_14px_32px_rgba(0,0,0,0.4)]'
                    : 'bg-[#0D3528] border-[#C9A24B]/35 hover:border-[#C9A24B]/70'
                }`}
              >
                <div className="space-y-3">
                  {/* Gradient Banner Swatch */}
                  <div
                    className="h-16 w-full rounded-xl border p-3 flex items-end justify-between shadow-inner"
                    style={{
                      background: buildThemeBackgroundGradient(t),
                      borderColor: t.accent1,
                    }}
                  >
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-black/35"
                      style={{ color: t.accent2 }}
                    >
                      {preset.badge}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/40"
                        style={{ backgroundColor: t.accent1 }}
                      />
                      <span
                        className="w-4 h-4 rounded-full border border-white/40"
                        style={{ backgroundColor: t.accent2 }}
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#F7F3EA]">
                      {preset.name}
                    </h3>
                    <p className="text-[11px] text-[#E7C97E] mt-0.5">{preset.tagline}</p>
                    <p className="text-xs text-[#F7F3EA]/78 leading-relaxed mt-1.5">
                      {preset.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E7C97E] text-[#0A2E23] shadow-md'
                      : 'bg-[#08221A] hover:bg-[#144636] border border-[#C9A24B]/45 text-[#E7C97E]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{isSelected ? 'Sedang Dipakai ✓' : 'Pakai Warna Ini'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* LANGKAH 3: PERACIK DEGRADASI WARNA SENDIRI */}
      <section className="rounded-2xl bg-[#0D3528] border border-[#C9A24B]/50 p-5 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#154837] border border-[#C9A24B]/45 flex items-center justify-center shrink-0">
            <Sliders className="w-5 h-5 text-[#E7C97E]" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E7C97E]">
              Langkah 2 · Racik Warna Degradasi Sendiri (Opsional)
            </p>
            <h3 className="font-serif text-lg font-semibold text-[#F7F3EA]">
              Sesuaikan Gradasi Latar &amp; Kilau Aksen
            </h3>
            <p className="text-xs text-[#F7F3EA]/75 leading-relaxed">
              Pilih 3 tingkat warna gelap untuk gradasi latar dan 2 warna kilau aksen.
              Pengaman kontras otomatis menjaga latar tetap gelap (kecerahan maksimal 16%)
              supaya tulisan selalu mudah dibaca.
            </p>
          </div>
        </div>

        {guardrailNotice && (
          <div className="rounded-xl bg-amber-950/60 border border-amber-400/50 p-3.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>{guardrailNotice}</span>
          </div>
        )}

        {/* Background 3-Stop Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              key: 'bgDeep' as const,
              label: 'Warna Dasar Gelap',
              hint: 'Latar paling dalam & kaki halaman',
              value: theme.bgDeep,
            },
            {
              key: 'bgMid' as const,
              label: 'Warna Dasar Tengah',
              hint: 'Warna utama setiap bagian',
              value: theme.bgMid,
            },
            {
              key: 'bgLight' as const,
              label: 'Warna Dasar Terang',
              hint: 'Kilau lembut gradasi latar',
              value: theme.bgLight,
            },
          ].map((item) => (
            <label
              key={item.key}
              className="rounded-xl bg-[#08221A] border border-[#C9A24B]/35 p-3.5 space-y-2 block cursor-pointer"
            >
              <span className="block text-xs font-bold text-[#E7C97E]">{item.label}</span>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={item.value}
                  onChange={(e) => handleCustomBgChange(item.key, e.target.value)}
                  className="w-12 h-11 rounded-lg border border-[#C9A24B]/50 bg-transparent cursor-pointer shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-[#F7F3EA]">{item.value}</p>
                  <p className="text-[11px] text-[#F7F3EA]/65 leading-snug">{item.hint}</p>
                </div>
              </div>
            </label>
          ))}
        </div>

        {/* Accent 2-Stop Pickers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              key: 'accent1' as const,
              label: 'Warna Aksen Mewah 1',
              hint: 'Bingkai, garis pembatas, ikon & tombol',
              value: theme.accent1,
            },
            {
              key: 'accent2' as const,
              label: 'Warna Aksen Kilau 2',
              hint: 'Sorotan metalik & judul utama',
              value: theme.accent2,
            },
          ].map((item) => (
            <label
              key={item.key}
              className="rounded-xl bg-[#08221A] border border-[#C9A24B]/35 p-3.5 space-y-2 block cursor-pointer"
            >
              <span className="block text-xs font-bold text-[#E7C97E]">{item.label}</span>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={item.value}
                  onChange={(e) => handleCustomAccentChange(item.key, e.target.value)}
                  className="w-12 h-11 rounded-lg border border-[#C9A24B]/50 bg-transparent cursor-pointer shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-[#F7F3EA]">{item.value}</p>
                  <p className="text-[11px] text-[#F7F3EA]/65 leading-snug">{item.hint}</p>
                </div>
              </div>
            </label>
          ))}
        </div>

        {/* Gradient Angle Selector */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#E7C97E]">Arah Degradasi Latar</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ANGLE_OPTIONS.map((opt) => {
              const active = theme.gradientAngle === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleAngleChange(opt.value)}
                  className={`min-h-[54px] px-4 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-[#E7C97E] text-[#0A2E23] border-[#FFF5D6] shadow-md'
                      : 'bg-[#08221A] text-[#F7F3EA] border-[#C9A24B]/35 hover:border-[#C9A24B]/70'
                  }`}
                >
                  <span className="block text-xs font-extrabold">{opt.label}</span>
                  <span
                    className={`block text-[11px] ${
                      active ? 'text-[#0A2E23]/80' : 'text-[#F7F3EA]/65'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Readability Safety Indicator */}
        <div className="rounded-xl bg-[#08221A] border border-[#C9A24B]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-emerald-200">
            <Sparkles className="w-4 h-4 text-[#E7C97E] shrink-0" />
            <span>
              Kontras tulisan aman terbaca · Kecerahan latar:{' '}
              <strong className="tabular-nums">{Math.round(maxBgLum * 100)}%</strong> (maksimal 16%)
            </span>
          </div>
          <span className="text-[#F7F3EA]/70">
            Kartu acara &amp; teks otomatis diserasikan
          </span>
        </div>
      </section>
    </div>
  );
}
