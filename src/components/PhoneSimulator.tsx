import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  BatteryFull,
  ChevronLeft,
  ChevronRight,
  Delete,
  Eye,
  EyeOff,
  Grid3X3,
  Lock,
  Pin,
  Search,
  Signal,
  Unlock,
  Wifi,
  X,
} from 'lucide-react';
import type {
  AccentSeed,
  AppCategory,
  LauncherApp,
  LauncherPrefs,
  WallpaperOption,
} from '../types/launcher';
import { APP_CATALOG, DEFAULT_VAULT_PIN } from '../data/defaults';
import { verifyStoredPin } from '../lib/vaultCrypto';
import { AppIcon } from './AppIcon';

type PhoneScreen = 'home' | 'drawer' | 'vault' | 'app';

interface PhoneSimulatorProps {
  prefs: LauncherPrefs;
  accent: AccentSeed;
  wallpaper: WallpaperOption;
  applicationId: string;
  versionName: string;
  onHideApp: (appId: string) => void;
  onUnhideApp: (appId: string) => void;
  onToggleDock: (appId: string) => void;
  onMoveHomeApp: (appId: string, direction: -1 | 1) => void;
  onVaultUnlockedChange?: (unlocked: boolean) => void;
  pinChangedOnce: boolean;
}

const CATEGORIES: Array<'All' | AppCategory> = ['All', 'Work', 'Media', 'Tools', 'Social'];

export function PhoneSimulator({
  prefs,
  accent,
  wallpaper,
  applicationId,
  versionName,
  onHideApp,
  onUnhideApp,
  onToggleDock,
  onMoveHomeApp,
  pinChangedOnce,
}: PhoneSimulatorProps) {
  const [screen, setScreen] = useState<PhoneScreen>('home');
  const [activeApp, setActiveApp] = useState<LauncherApp | null>(null);
  const [contextAppId, setContextAppId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerCategory, setDrawerCategory] = useState<'All' | AppCategory>('All');
  const [now, setNow] = useState(() => new Date());
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  // Vault state
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setWallpaperFailed(false);
  }, [wallpaper.id]);

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const [hourStr, minStr] = timeString.split(':');
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const hiddenSet = useMemo(() => new Set(prefs.hiddenIds), [prefs.hiddenIds]);
  const dockSet = useMemo(() => new Set(prefs.dockIds), [prefs.dockIds]);

  const visibleApps = useMemo(
    () => APP_CATALOG.filter((app) => !hiddenSet.has(app.id)),
    [hiddenSet]
  );

  const dockApps = useMemo(
    () =>
      prefs.dockIds
        .map((id) => APP_CATALOG.find((a) => a.id === id))
        .filter((a): a is LauncherApp => Boolean(a) && !hiddenSet.has(a!.id)),
    [prefs.dockIds, hiddenSet]
  );

  const homeApps = useMemo(() => {
    const ordered = prefs.homeOrder
      .map((id) => APP_CATALOG.find((a) => a.id === id))
      .filter(
        (a): a is LauncherApp =>
          Boolean(a) && !hiddenSet.has(a!.id) && !dockSet.has(a!.id)
      );
    const trimmedQuery = searchQuery.trim().toLowerCase();
    if (!trimmedQuery) return ordered;
    return visibleApps.filter(
      (a) =>
        a.name.toLowerCase().includes(trimmedQuery) ||
        a.packageName.toLowerCase().includes(trimmedQuery)
    );
  }, [prefs.homeOrder, hiddenSet, dockSet, searchQuery, visibleApps]);

  const drawerApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleApps
      .filter((a) => drawerCategory === 'All' || a.category === drawerCategory)
      .filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [visibleApps, drawerCategory, searchQuery]);

  const hiddenApps = useMemo(
    () => APP_CATALOG.filter((a) => hiddenSet.has(a.id)),
    [hiddenSet]
  );

  const contextApp = useMemo(
    () => APP_CATALOG.find((a) => a.id === contextAppId) ?? null,
    [contextAppId]
  );

  const isLightWallpaper = wallpaper.tone === 'light';
  const homeTextClass = isLightWallpaper ? 'text-slate-900' : 'text-white';
  const homeMutedClass = isLightWallpaper ? 'text-slate-700' : 'text-white/75';
  const glassSurface = isLightWallpaper
    ? 'bg-white/78 text-slate-900 border border-slate-900/10 backdrop-blur-md'
    : 'bg-slate-950/55 text-white border border-white/15 backdrop-blur-md';

  const sheetBg = prefs.darkPhone
    ? 'bg-[#11161C]/96 text-slate-100'
    : 'bg-[#F8FAFC]/96 text-slate-900';
  const sheetSubtle = prefs.darkPhone ? 'text-slate-400' : 'text-slate-500';
  const sheetBorder = prefs.darkPhone ? 'border-white/10' : 'border-slate-200';
  const accentColor = prefs.darkPhone ? accent.primaryDark : accent.primary;

  function openApp(app: LauncherApp) {
    setContextAppId(null);
    setActiveApp(app);
    setScreen('app');
  }

  function goHome() {
    setContextAppId(null);
    setActiveApp(null);
    setPinEntry('');
    setPinError(null);
    setScreen('home');
  }

  async function handlePinDigit(digit: string) {
    if (pinEntry.length >= 4) return;
    setPinError(null);
    const next = pinEntry + digit;
    setPinEntry(next);

    if (next.length === 4) {
      const ok = await verifyStoredPin(next);
      if (ok) {
        setVaultUnlocked(true);
        setPinEntry('');
        setPinError(null);
      } else {
        setPinError('Incorrect PIN. Try again.');
        window.setTimeout(() => setPinEntry(''), 260);
      }
    }
  }

  return (
    <div className="flex flex-col items-center justify-center w-full">
      {/* Device Bezel */}
      <div className="relative w-[332px] sm:w-[348px] h-[704px] rounded-[46px] p-[11px] bg-[#16191F] shadow-[0_28px_70px_-20px_rgba(15,23,42,0.45)] ring-1 ring-white/10">
        {/* Physical side buttons */}
        <span className="absolute -right-[3px] top-[148px] w-[3px] h-14 rounded-r bg-[#2B303A]" aria-hidden="true" />
        <span className="absolute -left-[3px] top-[132px] w-[3px] h-10 rounded-l bg-[#2B303A]" aria-hidden="true" />
        <span className="absolute -left-[3px] top-[186px] w-[3px] h-16 rounded-l bg-[#2B303A]" aria-hidden="true" />

        {/* Screen Viewport */}
        <div
          className="relative w-full h-full rounded-[36px] overflow-hidden flex flex-col select-none"
          style={{ background: wallpaper.gradientCss }}
        >
          {/* Wallpaper Image Layer */}
          {wallpaper.imageUrl && !wallpaperFailed && (
            <img
              src={wallpaper.imageUrl}
              alt={wallpaper.name}
              referrerPolicy="no-referrer"
              onError={() => setWallpaperFailed(true)}
              className={`absolute inset-0 w-full h-full ${wallpaper.imageClassName ?? 'object-cover'}`}
            />
          )}

          {/* Measured contrast scrim */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: wallpaper.scrimCss }}
          />

          {/* Android 15 Status Bar */}
          <div
            className={`relative z-30 flex items-center justify-between px-6 pt-3 pb-1 text-[11px] font-semibold tabular-nums ${
              screen === 'home' ? homeTextClass : prefs.darkPhone ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            <span>{timeString}</span>
            {/* Camera punch-hole */}
            <span
              className="w-3 h-3 rounded-full bg-black ring-1 ring-white/15"
              aria-hidden="true"
            />
            <span className="flex items-center gap-1.5">
              <Signal className="w-3 h-3" strokeWidth={2.2} />
              <Wifi className="w-3 h-3" strokeWidth={2.2} />
              <BatteryFull className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </div>

          {/* HOME SCREEN */}
          {screen === 'home' && (
            <div className="relative z-10 flex-1 flex flex-col px-5 pt-4 pb-3 overflow-hidden">
              {/* Clock & At-a-Glance Widget */}
              <div className={`mb-5 ${homeTextClass}`}>
                {prefs.clockStyle === 'stacked' && (
                  <div className="flex items-end justify-between">
                    <div className="leading-[0.9] font-display font-semibold tracking-tight tabular-nums">
                      <div className="text-[54px]">{hourStr}</div>
                      <div className="text-[54px] opacity-85">{minStr}</div>
                    </div>
                    {prefs.showWeatherGlance && (
                      <div className={`text-right text-xs pb-1.5 ${homeMutedClass}`}>
                        <div className={`font-medium ${homeTextClass}`}>{dateString}</div>
                        <div className="mt-0.5 tabular-nums">18°C · Clear</div>
                      </div>
                    )}
                  </div>
                )}

                {prefs.clockStyle === 'inline' && (
                  <div className="text-center pt-2 pb-1">
                    <div className="font-display text-[52px] font-semibold leading-none tracking-tight tabular-nums">
                      {timeString}
                    </div>
                    {prefs.showWeatherGlance && (
                      <div className={`mt-2 text-xs font-medium ${homeMutedClass}`}>
                        {dateString} · 18°C Clear
                      </div>
                    )}
                  </div>
                )}

                {prefs.clockStyle === 'minimal' && (
                  <div className="pt-2 pb-1">
                    <div className="font-display text-2xl font-semibold tracking-tight">
                      {dateString}
                    </div>
                    {prefs.showWeatherGlance && (
                      <div className={`mt-1 text-xs tabular-nums ${homeMutedClass}`}>
                        18°C · {visibleApps.length} visible · {hiddenApps.length} in vault
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Search Bar */}
              {prefs.showSearchBar && (
                <div className={`flex items-center gap-2 px-3.5 h-10 rounded-full mb-5 ${glassSurface}`}>
                  <Search className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search apps or packages"
                    className="w-full bg-transparent text-xs outline-none placeholder:opacity-65"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="p-0.5 opacity-75 hover:opacity-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* App Grid */}
              <div className="flex-1 overflow-y-auto phone-scroll pr-0.5">
                {homeApps.length === 0 ? (
                  <div className={`text-center py-8 text-xs ${homeMutedClass}`}>
                    No matching apps on screen.
                  </div>
                ) : (
                  <div
                    className={`grid gap-y-4 gap-x-2 ${
                      prefs.gridColumns === 5 ? 'grid-cols-5' : 'grid-cols-4'
                    }`}
                  >
                    {homeApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => openApp(app)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setContextAppId(app.id);
                        }}
                        title="Click to launch · Right-click for options"
                        className="group flex flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-xl py-0.5 active:scale-95 transition-transform"
                      >
                        <AppIcon
                          app={app}
                          shape={prefs.iconShape}
                          size={prefs.gridColumns === 5 ? 'sm' : 'md'}
                        />
                        {prefs.showLabels && (
                          <span
                            className={`text-[10.5px] font-medium leading-tight max-w-full truncate px-0.5 ${homeTextClass}`}
                          >
                            {app.name}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Drawer & Vault Quick Row */}
              <div className="flex items-center justify-between pt-3 pb-2.5 px-1">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setScreen('drawer');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-opacity hover:opacity-95 ${glassSurface}`}
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>Apps</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('vault')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-opacity hover:opacity-95 ${glassSurface}`}
                >
                  <Lock className="w-3 h-3" />
                  <span>Vault ({hiddenApps.length})</span>
                </button>
              </div>

              {/* Dock */}
              <div className={`px-3 py-2.5 rounded-[26px] ${glassSurface}`}>
                <div className="flex items-center justify-around gap-1">
                  {dockApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => openApp(app)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextAppId(app.id);
                      }}
                      title={`${app.name} · Right-click for options`}
                      className="active:scale-95 transition-transform rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                      <AppIcon app={app} shape={prefs.iconShape} size="md" />
                    </button>
                  ))}
                  {dockApps.length === 0 && (
                    <span className="text-[11px] opacity-75 py-2.5">
                      Right-click any app to pin to dock
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* APP DRAWER */}
          {screen === 'drawer' && (
            <div className={`relative z-20 flex-1 flex flex-col px-4 pt-3 pb-2 overflow-hidden backdrop-blur-xl ${sheetBg}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-semibold">All apps</h3>
                <button
                  type="button"
                  onClick={goHome}
                  className={`text-xs font-medium px-2.5 py-1 rounded-lg hover:opacity-80 ${sheetSubtle}`}
                >
                  Close
                </button>
              </div>

              <div
                className={`flex items-center gap-2 px-3 h-9 rounded-xl border mb-3 ${sheetBorder} ${
                  prefs.darkPhone ? 'bg-white/5' : 'bg-white'
                }`}
              >
                <Search className={`w-3.5 h-3.5 shrink-0 ${sheetSubtle}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter installed apps"
                  className="w-full bg-transparent text-xs outline-none"
                />
              </div>

              {/* Category Filter */}
              <div className="flex items-center gap-1 mb-3 overflow-x-auto phone-scroll">
                {CATEGORIES.map((cat) => {
                  const active = drawerCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDrawerCategory(cat)}
                      style={active ? { backgroundColor: accentColor } : undefined}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? prefs.darkPhone
                            ? 'text-slate-950'
                            : 'text-white'
                          : `${sheetSubtle} hover:opacity-90`
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* List Rows */}
              <div className="flex-1 overflow-y-auto phone-scroll divide-y divide-slate-500/10">
                {drawerApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => openApp(app)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1"
                    >
                      <AppIcon app={app} shape={prefs.iconShape} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate">{app.name}</div>
                        <div className={`text-[10.5px] font-mono truncate ${sheetSubtle}`}>
                          {app.packageName}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onHideApp(app.id)}
                      title="Hide in encrypted vault"
                      className={`p-2 rounded-lg transition-colors ${sheetSubtle} hover:text-teal-500`}
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {drawerApps.length === 0 && (
                  <div className={`text-center text-xs py-10 ${sheetSubtle}`}>
                    No apps match your filter.
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setScreen('vault')}
                className={`mt-2 pt-2.5 pb-1 border-t ${sheetBorder} flex items-center justify-between text-xs font-medium`}
              >
                <span className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  Private Vault
                </span>
                <span className={`tabular-nums ${sheetSubtle}`}>{hiddenApps.length} hidden</span>
              </button>
            </div>
          )}

          {/* PRIVATE VAULT SCREEN */}
          {screen === 'vault' && (
            <div className={`relative z-20 flex-1 flex flex-col px-5 pt-3 pb-3 overflow-hidden backdrop-blur-xl ${sheetBg}`}>
              <div className="flex items-center justify-between mb-4">
                <button
                  type="button"
                  onClick={goHome}
                  className={`flex items-center gap-1 text-xs font-medium ${sheetSubtle} hover:opacity-100`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Home</span>
                </button>
                {vaultUnlocked && (
                  <button
                    type="button"
                    onClick={() => setVaultUnlocked(false)}
                    className="text-xs font-medium flex items-center gap-1"
                    style={{ color: accentColor }}
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock</span>
                  </button>
                )}
              </div>

              {!vaultUnlocked ? (
                <div className="flex-1 flex flex-col items-center justify-center">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
                    style={{
                      backgroundColor: prefs.darkPhone ? accent.containerDark : accent.containerLight,
                      color: prefs.darkPhone ? accent.onContainerDark : accent.onContainerLight,
                    }}
                  >
                    <Lock className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold">Private Vault</h3>
                  <p className={`text-[11.5px] text-center mt-1 mb-5 max-w-[210px] ${sheetSubtle}`}>
                    AES-256-GCM encrypted app list
                    {!pinChangedOnce ? ` · Default PIN ${DEFAULT_VAULT_PIN}` : ''}
                  </p>

                  {/* PIN Indicators */}
                  <div className="flex items-center gap-3 mb-2">
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        style={
                          i < pinEntry.length ? { backgroundColor: accentColor, borderColor: accentColor } : undefined
                        }
                        className={`w-3 h-3 rounded-full border transition-colors ${
                          prefs.darkPhone ? 'border-white/30' : 'border-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="h-5 text-[11px] text-rose-500 font-medium">
                    {pinError ?? ''}
                  </div>

                  {/* Numeric Keypad */}
                  <div className="grid grid-cols-3 gap-3 mt-2 w-full max-w-[228px]">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handlePinDigit(digit)}
                        className={`h-12 rounded-2xl font-display text-lg font-medium tabular-nums transition-colors active:scale-95 ${
                          prefs.darkPhone
                            ? 'bg-white/8 hover:bg-white/14 text-white'
                            : 'bg-slate-200/75 hover:bg-slate-200 text-slate-900'
                        }`}
                      >
                        {digit}
                      </button>
                    ))}
                    <div />
                    <button
                      type="button"
                      onClick={() => handlePinDigit('0')}
                      className={`h-12 rounded-2xl font-display text-lg font-medium tabular-nums transition-colors active:scale-95 ${
                        prefs.darkPhone
                          ? 'bg-white/8 hover:bg-white/14 text-white'
                          : 'bg-slate-200/75 hover:bg-slate-200 text-slate-900'
                      }`}
                    >
                      0
                    </button>
                    <button
                      type="button"
                      aria-label="Delete digit"
                      onClick={() => setPinEntry((prev) => prev.slice(0, -1))}
                      className={`h-12 rounded-2xl flex items-center justify-center transition-colors ${sheetSubtle} hover:opacity-100`}
                    >
                      <Delete className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex items-center gap-2 mb-1">
                    <Unlock className="w-4 h-4" style={{ color: accentColor }} />
                    <h3 className="font-display text-lg font-semibold">Private Vault</h3>
                  </div>
                  <p className={`text-[11.5px] mb-4 ${sheetSubtle}`}>
                    Decrypted in memory · {hiddenApps.length} hidden apps
                  </p>

                  <div className="flex-1 overflow-y-auto phone-scroll divide-y divide-slate-500/10">
                    {hiddenApps.map((app) => (
                      <div key={app.id} className="flex items-center justify-between gap-2 py-3">
                        <button
                          type="button"
                          onClick={() => openApp(app)}
                          className="flex items-center gap-3 text-left min-w-0 flex-1"
                        >
                          <AppIcon app={app} shape={prefs.iconShape} size="sm" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium truncate">{app.name}</div>
                            <div className={`text-[10px] font-mono truncate ${sheetSubtle}`}>
                              {app.packageName}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUnhideApp(app.id)}
                          title="Restore to launcher"
                          className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium hover:opacity-85"
                          style={{ color: accentColor }}
                        >
                          <Eye className="w-3 h-3" />
                          <span>Restore</span>
                        </button>
                      </div>
                    ))}
                    {hiddenApps.length === 0 && (
                      <div className={`text-center text-xs py-12 ${sheetSubtle}`}>
                        Your vault is empty. Right-click any home app or tap the eye icon in the drawer to hide apps here.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SIMULATED APP LAUNCH VIEW */}
          {screen === 'app' && activeApp && (
            <div className={`relative z-20 flex-1 flex flex-col px-5 pt-4 pb-3 ${sheetBg}`}>
              <div className="flex items-center justify-between mb-8">
                <button
                  type="button"
                  onClick={goHome}
                  className={`flex items-center gap-1 text-xs font-medium ${sheetSubtle}`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to launcher</span>
                </button>
                <span className={`text-[10px] font-mono ${sheetSubtle}`}>Activity</span>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center text-center px-3">
                <AppIcon app={activeApp} shape={prefs.iconShape} size="lg" />
                <h3 className="font-display text-2xl font-semibold mt-4">{activeApp.name}</h3>
                <p className={`text-[11px] font-mono mt-1 break-all ${sheetSubtle}`}>
                  {activeApp.packageName}
                </p>
                <p className={`text-xs mt-4 leading-relaxed max-w-[230px] ${sheetSubtle}`}>
                  {activeApp.description}
                </p>

                <div className={`w-full mt-8 pt-5 border-t ${sheetBorder} flex flex-col gap-2`}>
                  <button
                    type="button"
                    onClick={() => {
                      if (hiddenSet.has(activeApp.id)) {
                        onUnhideApp(activeApp.id);
                      } else {
                        onHideApp(activeApp.id);
                      }
                      goHome();
                    }}
                    style={{ backgroundColor: accentColor }}
                    className={`w-full h-10 rounded-xl text-xs font-medium transition-opacity hover:opacity-90 ${
                      prefs.darkPhone ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    {hiddenSet.has(activeApp.id) ? 'Restore to Home Screen' : 'Hide in Private Vault'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleDock(activeApp.id);
                    }}
                    className={`w-full h-10 rounded-xl text-xs font-medium border ${sheetBorder} transition-opacity hover:opacity-85`}
                  >
                    {dockSet.has(activeApp.id) ? 'Remove from Dock' : 'Pin to Dock'}
                  </button>
                </div>
              </div>
              <div className={`text-center text-[10px] font-mono ${sheetSubtle}`}>
                Launched by {applicationId} v{versionName}
              </div>
            </div>
          )}

          {/* CONTEXT ACTION SHEET (Right-click on app icon) */}
          {contextApp && (
            <div
              className="absolute inset-0 z-40 bg-black/45 backdrop-blur-[2px] flex items-end p-3"
              onClick={() => setContextAppId(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full rounded-3xl p-4 border ${sheetBorder} ${sheetBg}`}
              >
                <div className="flex items-center gap-3 pb-3 mb-2 border-b border-slate-500/15">
                  <AppIcon app={contextApp} shape={prefs.iconShape} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{contextApp.name}</div>
                    <div className={`text-[10.5px] font-mono truncate ${sheetSubtle}`}>
                      {contextApp.packageName}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleDock(contextApp.id);
                      setContextAppId(null);
                    }}
                    className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs font-medium hover:bg-slate-500/10 text-left"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>{dockSet.has(contextApp.id) ? 'Unpin from dock' : 'Pin to dock'}</span>
                  </button>

                  {!dockSet.has(contextApp.id) && (
                    <div className="flex items-center gap-2 px-2 py-1">
                      <button
                        type="button"
                        onClick={() => onMoveHomeApp(contextApp.id, -1)}
                        className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium ${sheetBorder} hover:bg-slate-500/10`}
                      >
                        <ChevronLeft className="w-3 h-3" />
                        <span>Earlier</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveHomeApp(contextApp.id, 1)}
                        className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[11px] font-medium ${sheetBorder} hover:bg-slate-500/10`}
                      >
                        <span>Later</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onHideApp(contextApp.id);
                      setContextAppId(null);
                    }}
                    className="flex items-center gap-2.5 px-2 py-2 rounded-xl text-xs font-medium hover:bg-slate-500/10 text-left"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Move to Private Vault</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Android Gesture Navigation Pill */}
          <div className="relative z-30 flex items-center justify-center h-6 shrink-0">
            <button
              type="button"
              onClick={goHome}
              aria-label="Go home"
              className="py-2 px-8 group"
            >
              <span
                className={`block w-28 h-1 rounded-full transition-opacity opacity-70 group-hover:opacity-100 ${
                  screen === 'home'
                    ? isLightWallpaper
                      ? 'bg-slate-900'
                      : 'bg-white'
                    : prefs.darkPhone
                    ? 'bg-white'
                    : 'bg-slate-900'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Subtle interaction tip */}
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
        <span>Click any icon to launch, right-click to reorder, pin, or hide in Vault.</span>
      </p>
    </div>
  );
}
