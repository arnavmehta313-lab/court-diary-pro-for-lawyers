import { useEffect, useState } from 'react';
import { Palette, Check } from 'lucide-react';
import { THEMES, ThemeId, getTheme, setTheme } from '../lib/theme';

/** Settings card: choose the colour theme for the whole app. */
export default function AppearanceCard() {
  const [current, setCurrent] = useState<ThemeId>(getTheme);
  useEffect(() => {
    const on = (e: Event) => setCurrent((e as CustomEvent).detail);
    window.addEventListener('cdp-theme-changed', on);
    return () => window.removeEventListener('cdp-theme-changed', on);
  }, []);

  return (
    <div className="bg-surface rounded-xl border border-slate-200 p-6 space-y-4" id="appearance-card">
      <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-200 pb-3">
        <Palette size={16} className="text-amber-500" /> Appearance
      </h3>
      <div className="grid grid-cols-3 gap-3">
        {THEMES.map((t) => {
          const active = t.id === current;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              id={`theme-${t.id}`}
              className={`text-left rounded-xl border p-2 transition-colors cursor-pointer ${active ? 'border-amber-500 ring-1 ring-amber-500' : 'border-slate-200 hover:border-slate-350'}`}
            >
              <div className="h-14 rounded-lg overflow-hidden flex" style={{ background: t.swatch[0] }}>
                <div className="w-1/3 h-full" style={{ background: t.id === 'paper' ? '#172033' : t.swatch[1] }} />
                <div className="flex-1 p-2 space-y-1.5">
                  <div className="h-2 w-3/4 rounded" style={{ background: t.swatch[1], outline: `1px solid ${t.id === 'paper' ? '#DFD7C8' : 'rgba(255,255,255,0.08)'}` }} />
                  <div className="flex gap-1">
                    <span className="h-2.5 w-6 rounded" style={{ background: t.swatch[2] }} />
                    <span className="h-2.5 w-6 rounded" style={{ background: t.swatch[3] }} />
                  </div>
                </div>
              </div>
              <p className="mt-2 flex items-center justify-between text-[12px] font-semibold text-slate-900">
                {t.name} {active && <Check size={13} className="text-amber-600" />}
              </p>
              <p className="text-[10.5px] leading-snug text-slate-500">{t.note}</p>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-500">Saved on this computer. You can also switch from the palette button at the bottom of the left menu.</p>
    </div>
  );
}
