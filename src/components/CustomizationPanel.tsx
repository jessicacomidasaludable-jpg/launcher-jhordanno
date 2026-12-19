import { RotateCcw } from 'lucide-react';
import type { ClockStyle, IconShape, LauncherPrefs } from '../types/launcher';
import { ACCENT_SEEDS, WALLPAPERS } from '../data/defaults';
import { LauncherIconMark } from './LauncherIconMark';

interface CustomizationPanelProps {
  prefs: LauncherPrefs;
  onChange: (next: LauncherPrefs) => void;
  onReset: () => void;
  onOpenVaultTab: () => void;
  onOpenCodeTab: () => void;
}

const ICON_SHAPES: Array<{ id: IconShape; label: string }> = [
  { id: 'squircle', label: 'Squircle' },
  { id: 'circle', label: 'Circle' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'teardrop', label: 'Teardrop' },
];

const CLOCK_STYLES: Array<{ id: ClockStyle; label: string }> = [
  { id: 'stacked', label: 'Stacked' },
  { id: 'inline', label: 'Inline' },
  { id: 'minimal', label: 'Date Only' },
];

export function CustomizationPanel({
  prefs,
  onChange,
  onReset,
  onOpenVaultTab,
  onOpenCodeTab,
}: CustomizationPanelProps) {
  function update<K extends keyof LauncherPrefs>(key: K, value: LauncherPrefs[K]) {
    onChange({ ...prefs, [key]: value });
  }

  return (
    <div className="bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3.5 min-w-0">
          <LauncherIconMark shape={prefs.iconShape} size={46} />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Launcher Appearance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Adaptive icon and theme sync live into Kotlin &amp; XML.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Wallpaper */}
      <div>
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
          Wallpaper
        </div>
        <div className="grid grid-cols-5 gap-2">
          {WALLPAPERS.map((wp) => {
            const active = prefs.wallpaperId === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => update('wallpaperId', wp.id)}
                title={wp.name}
                className={`relative h-14 rounded-xl overflow-hidden transition-transform active:scale-95 ${
                  active
                    ? 'ring-2 ring-teal-600 dark:ring-teal-400 ring-offset-2 ring-offset-white dark:ring-offset-[#131820]'
                    : 'ring-1 ring-slate-200 dark:ring-slate-700 hover:opacity-90'
                }`}
                style={{ background: wp.gradientCss }}
              >
                {wp.imageUrl && (
                  <img
                    src={wp.imageUrl}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full ${wp.imageClassName ?? 'object-cover'}`}
                  />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          Selected: {WALLPAPERS.find((w) => w.id === prefs.wallpaperId)?.name}
        </div>
      </div>

      {/* Material You Seed Accent */}
      <div>
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
          Material 3 Accent Seed
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_SEEDS.map((seed) => {
            const active = prefs.accentId === seed.id;
            return (
              <button
                key={seed.id}
                type="button"
                onClick={() => update('accentId', seed.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-slate-900 dark:border-slate-100 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: prefs.darkPhone ? seed.primaryDark : seed.primary }}
                />
                <span>{seed.name.split(' ')[1] ?? seed.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Icon Shape */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Icon Shape
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70">
            {ICON_SHAPES.map((shape) => {
              const active = prefs.iconShape === shape.id;
              return (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => update('iconShape', shape.id)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {shape.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Clock Style
          </div>
          <div className="flex flex-col gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70">
            {CLOCK_STYLES.map((style) => {
              const active = prefs.clockStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => update('clockStyle', style.id)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-colors text-left whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Layout Controls */}
      <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Home Grid Columns
          </span>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            {([4, 5] as const).map((cols) => (
              <button
                key={cols}
                type="button"
                onClick={() => update('gridColumns', cols)}
                className={`px-3 py-1 text-xs font-medium rounded-md tabular-nums transition-colors ${
                  prefs.gridColumns === cols
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {cols} cols
              </button>
            ))}
          </div>
        </div>

        {(
          [
            ['showLabels', 'Show app labels'],
            ['showSearchBar', 'Show home search bar'],
            ['showWeatherGlance', 'Show date & weather glance'],
            ['darkPhone', 'Dark Material 3 sheets'],
          ] as Array<[keyof LauncherPrefs, string]>
        ).map(([key, label]) => {
          const checked = Boolean(prefs[key]);
          return (
            <label
              key={key}
              className="flex items-center justify-between gap-4 cursor-pointer py-0.5"
            >
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {label}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => update(key, !checked)}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  checked ? 'bg-teal-700 dark:bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>
          );
        })}
      </div>

      {/* Contextual Jump Actions */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenVaultTab}
          className="flex-1 min-w-[140px] py-2 px-4 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          Inspect Vault Crypto
        </button>
        <button
          type="button"
          onClick={onOpenCodeTab}
          className="flex-1 min-w-[140px] py-2 px-4 rounded-lg text-xs font-medium bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          View Kotlin Code
        </button>
      </div>
    </div>
  );
}
