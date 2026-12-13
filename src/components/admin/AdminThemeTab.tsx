import { Check, CheckCircle2, Palette, Sparkles } from 'lucide-react';
import {
  resolveWeddingTheme,
  WEDDING_THEMES,
  WeddingThemeId,
} from '../../lib/themes';

interface AdminThemeTabProps {
  selectedThemeId: WeddingThemeId;
  isSavingTheme: boolean;
  themeSuccessMsg: string;
  themeErrorMsg: string;
  onSelectTheme: (themeId: WeddingThemeId) => void;
}

export function AdminThemeTab({
  selectedThemeId,
  isSavingTheme,
  themeSuccessMsg,
  themeErrorMsg,
  onSelectTheme,
}: AdminThemeTabProps) {
  const activeTheme = resolveWeddingTheme(selectedThemeId);

  return (
    <div className="space-y-4">
      {/* Header Pengantar Tab Tema */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#68131d]/10 text-[#68131d] flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-playfair text-[19px] font-bold text-[#241412] leading-snug">
              Pilih Warna Tema Undangan
            </h2>
            <p className="text-[13px] text-[#705e56] mt-0.5 leading-relaxed">
              Ketuk lingkaran warna di bawah untuk langsung mengganti nuansa warna undangan bagi seluruh tamu.
            </p>
          </div>
        </div>

        {/* Notifikasi status simpan otomatis */}
        {isSavingTheme && (
          <div
            role="status"
            className="rounded-xl bg-[#fef9ec] border border-[#f2dca0] text-[#7a5813] px-3.5 py-2.5 text-[13px] font-medium flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 shrink-0 animate-pulse" aria-hidden="true" />
            <span>Menerapkan warna tema baru ke undangan...</span>
          </div>
        )}

        {themeSuccessMsg && !isSavingTheme && (
          <div
            role="status"
            className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] text-[#067647] px-3.5 py-2.5 text-[13px] font-semibold flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{themeSuccessMsg}</span>
          </div>
        )}

        {themeErrorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-3.5 py-2.5 text-[13px] font-medium"
          >
            {themeErrorMsg}
          </div>
        )}
      </div>

      {/* Pilihan 6 Tema Warna Mewah Berdegradasi dengan Tombol Lingkaran Pratinjau */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {WEDDING_THEMES.map((theme) => {
          const isSelected = activeTheme.id === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              disabled={isSavingTheme}
              onClick={() => onSelectTheme(theme.id)}
              aria-pressed={isSelected}
              className={`group text-left rounded-2xl p-4 border transition-all duration-200 flex items-center gap-3.5 cursor-pointer disabled:opacity-70 ${
                isSelected
                  ? 'bg-white border-2 border-[#68131d] shadow-sm'
                  : 'bg-white border-[#ece3d9] hover:border-[#cbb8a4] shadow-xs'
              }`}
            >
              {/* Lingkaran Pratinjau Warna Berdegradasi + Cincin Aksen Emas */}
              <div className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className={`block w-14 h-14 rounded-full p-[3px] shadow-sm transition-transform duration-200 group-hover:scale-105 ${
                    isSelected ? 'scale-105' : ''
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${theme.accentBright}, ${theme.accent}, ${theme.accentMuted})`,
                  }}
                >
                  <span
                    className="w-full h-full rounded-full flex items-center justify-center relative overflow-hidden ring-1 ring-white/35"
                    style={{
                      background: `linear-gradient(145deg, ${theme.primary} 0%, ${theme.primaryDeep} 52%, ${theme.primaryDark} 100%)`,
                    }}
                  >
                    <span
                      className="absolute inset-0 opacity-35"
                      style={{
                        background:
                          'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.65) 0%, transparent 55%)',
                      }}
                    />
                    {isSelected ? (
                      <span
                        className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center shadow"
                        style={{
                          backgroundColor: theme.accent,
                          color: theme.primaryDark,
                        }}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                      </span>
                    ) : (
                      <span
                        className="relative z-10 w-3 h-3 rounded-full ring-2 ring-white/50 shadow-sm"
                        style={{ backgroundColor: theme.accent }}
                      />
                    )}
                  </span>
                </span>
              </div>

              {/* Keterangan Nama & Deskripsi Singkat Tema */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-playfair text-[15.5px] font-bold text-[#241412] leading-tight">
                    {theme.name}
                  </span>
                  {theme.badge && (
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#f5efe6] text-[#6d5446] border border-[#e2d6c6]">
                      {theme.badge}
                    </span>
                  )}
                  {isSelected && (
                    <span
                      className="inline-block px-2 py-0.5 rounded-full text-[10.5px] font-bold text-white"
                      style={{
                        background: `linear-gradient(135deg, ${theme.primary}, ${theme.primaryDark})`,
                      }}
                    >
                      Aktif
                    </span>
                  )}
                </div>

                <p className="text-[12px] text-[#705e56] mt-1 leading-snug">
                  {theme.subtitle}
                </p>

                <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: theme.primary }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: theme.primaryDark }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: theme.accent }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: theme.bgCard }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pratinjau Langsung Tema Aktif */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-xs p-4 space-y-3">
        <p className="text-[12px] font-bold uppercase tracking-wider text-[#8c6d5f]">
          Pratinjau Tampilan ({activeTheme.name})
        </p>

        <div
          className="rounded-2xl p-5 border text-center transition-colors duration-300"
          style={{
            backgroundColor: activeTheme.bg,
            borderColor: activeTheme.accentSoft,
          }}
        >
          <div
            className="max-w-sm mx-auto rounded-2xl p-5 border-2 shadow-lg transition-colors duration-300"
            style={{
              backgroundColor: activeTheme.bgCard,
              borderColor: activeTheme.accent,
            }}
          >
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: activeTheme.accentMuted }}
            >
              Undangan Pernikahan
            </p>
            <h3
              className="font-script text-[32px] leading-tight mt-1"
              style={{ color: activeTheme.textHeading }}
            >
              Akram &amp; Anni Mujahida
            </h3>
            <div
              className="w-24 h-[1.5px] mx-auto my-2.5"
              style={{
                background: `linear-gradient(90deg, transparent, ${activeTheme.accent}, transparent)`,
              }}
            />
            <p
              className="text-[13px] leading-relaxed"
              style={{ color: activeTheme.textBody }}
            >
              Seluruh ornamen Rumah Adat Bugis, pepohonan, bunga, bingkai, foto, dan animasi undangan tetap utuh.
            </p>
            <span
              className="inline-flex items-center justify-center mt-3.5 px-5 py-2 rounded-full text-[12px] font-semibold text-white shadow-md"
              style={{
                background: `linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
                border: `1px solid ${activeTheme.accentBright}`,
              }}
            >
              Contoh Tombol Undangan
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
