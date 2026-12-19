import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Moon, Sun } from 'lucide-react';
import type {
  ActiveTab,
  EncryptedVaultRecord,
  GradleConfig,
  LauncherPrefs,
} from './types/launcher';
import {
  ACCENT_SEEDS,
  APP_CATALOG,
  DEFAULT_GRADLE_CONFIG,
  DEFAULT_PREFS,
  DEFAULT_VAULT_PIN,
  STORAGE_KEYS,
  WALLPAPERS,
} from './data/defaults';
import { generateAndroidProject } from './lib/codeGenerator';
import {
  encryptVaultPayload,
  ensureInitialVault,
  setStoredPinHash,
  verifyStoredPin,
} from './lib/vaultCrypto';
import { PhoneSimulator } from './components/PhoneSimulator';
import { CustomizationPanel } from './components/CustomizationPanel';
import { VaultCryptoView } from './components/VaultCryptoView';
import { SourceCodeView } from './components/SourceCodeView';
import { GradleConfigView } from './components/GradleConfigView';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'simulator', label: 'Simulator' },
  { id: 'vault', label: 'Vault Crypto' },
  { id: 'code', label: 'Source Code' },
  { id: 'gradle', label: 'Gradle Config' },
];

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [studioDark, setStudioDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.studioTheme);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false;
    } catch {
      return false;
    }
  });

  const [gradle, setGradle] = useState<GradleConfig>(() =>
    readJsonStorage(STORAGE_KEYS.gradle, DEFAULT_GRADLE_CONFIG)
  );
  const [prefs, setPrefs] = useState<LauncherPrefs>(() =>
    readJsonStorage(STORAGE_KEYS.prefs, DEFAULT_PREFS)
  );

  const [vaultRecord, setVaultRecord] = useState<EncryptedVaultRecord | null>(null);
  const [encryptedNotes, setEncryptedNotes] = useState<Record<string, string>>({});
  const [activeVaultPin, setActiveVaultPin] = useState<string>(DEFAULT_VAULT_PIN);
  const [pinChangedOnce, setPinChangedOnce] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.vaultPinHash) !== null &&
        localStorage.getItem('jhordanno.launcher.pinChanged') === 'true';
    } catch {
      return false;
    }
  });
  const [exporting, setExporting] = useState(false);

  // Sync Tailwind v4 class-based dark mode
  useEffect(() => {
    const root = document.documentElement;
    if (studioDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.studioTheme, studioDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [studioDark]);

  // Persist Gradle config
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.gradle, JSON.stringify(gradle));
    } catch {
      // Ignore
    }
  }, [gradle]);

  // Persist launcher preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs));
    } catch {
      // Ignore
    }
  }, [prefs]);

  // Initialize encrypted vault record on first load
  useEffect(() => {
    let cancelled = false;
    const hiddenPackages = APP_CATALOG.filter((a) => prefs.hiddenIds.includes(a.id)).map(
      (a) => a.packageName
    );
    ensureInitialVault(prefs.hiddenIds, hiddenPackages).then(({ record }) => {
      if (!cancelled) setVaultRecord(record);
    });
    return () => {
      cancelled = true;
    };
    // Run once at startup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function reencryptHiddenApps(
    nextHiddenIds: string[],
    pinToUse = activeVaultPin,
    incrementRotation = false,
    nextNotesMap: Record<string, string> = encryptedNotes
  ) {
    const hiddenPackages = APP_CATALOG.filter((a) => nextHiddenIds.includes(a.id)).map(
      (a) => a.packageName
    );
    const updated = await encryptVaultPayload(
      {
        hiddenAppIds: nextHiddenIds,
        hiddenPackages,
        vaultTitle: 'Private Vault',
        autoLockSeconds: 30,
        notes: 'Stored using AES-256-GCM mirroring EncryptedSharedPreferences.',
        notesMap: nextNotesMap,
      },
      pinToUse,
      vaultRecord?.version ?? 0,
      (vaultRecord?.keyRotationCount ?? 0) + (incrementRotation ? 1 : 0)
    );
    setVaultRecord(updated);
  }

  async function handleSaveNote(key: string, value: string, pinToUse = activeVaultPin) {
    const nextNotes = { ...encryptedNotes, [key]: value };
    setEncryptedNotes(nextNotes);
    await reencryptHiddenApps(prefs.hiddenIds, pinToUse, false, nextNotes);
  }

  async function handleDeleteNote(key: string, pinToUse = activeVaultPin) {
    const nextNotes = { ...encryptedNotes };
    delete nextNotes[key];
    setEncryptedNotes(nextNotes);
    await reencryptHiddenApps(prefs.hiddenIds, pinToUse, false, nextNotes);
  }

  function handleHideApp(appId: string) {
    if (prefs.hiddenIds.includes(appId)) return;
    const nextHiddenIds = [...prefs.hiddenIds, appId];
    const nextDockIds = prefs.dockIds.filter((id) => id !== appId);
    setPrefs({ ...prefs, hiddenIds: nextHiddenIds, dockIds: nextDockIds });
    void reencryptHiddenApps(nextHiddenIds);
  }

  function handleUnhideApp(appId: string) {
    if (!prefs.hiddenIds.includes(appId)) return;
    const nextHiddenIds = prefs.hiddenIds.filter((id) => id !== appId);
    const nextHomeOrder = prefs.homeOrder.includes(appId)
      ? prefs.homeOrder
      : [...prefs.homeOrder, appId];
    setPrefs({ ...prefs, hiddenIds: nextHiddenIds, homeOrder: nextHomeOrder });
    void reencryptHiddenApps(nextHiddenIds);
  }

  function handleToggleHidden(appId: string) {
    if (prefs.hiddenIds.includes(appId)) {
      handleUnhideApp(appId);
    } else {
      handleHideApp(appId);
    }
  }

  function handleToggleDock(appId: string) {
    if (prefs.dockIds.includes(appId)) {
      const nextDock = prefs.dockIds.filter((id) => id !== appId);
      const nextHome = prefs.homeOrder.includes(appId)
        ? prefs.homeOrder
        : [...prefs.homeOrder, appId];
      setPrefs({ ...prefs, dockIds: nextDock, homeOrder: nextHome });
    } else {
      const nextDock = [...prefs.dockIds.slice(0, 4), appId];
      setPrefs({ ...prefs, dockIds: nextDock });
    }
  }

  function handleMoveHomeApp(appId: string, direction: -1 | 1) {
    const list = [...prefs.homeOrder];
    const idx = list.indexOf(appId);
    if (idx === -1) return;
    const target = idx + direction;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    setPrefs({ ...prefs, homeOrder: list });
  }

  async function handleRotateKey(pin: string) {
    setActiveVaultPin(pin);
    await reencryptHiddenApps(prefs.hiddenIds, pin, true);
  }

  async function handleChangePin(currentPin: string, nextPin: string): Promise<boolean> {
    const valid = await verifyStoredPin(currentPin);
    if (!valid) return false;
    await setStoredPinHash(nextPin);
    setActiveVaultPin(nextPin);
    setPinChangedOnce(true);
    try {
      localStorage.setItem('jhordanno.launcher.pinChanged', 'true');
    } catch {
      // Ignore
    }
    await reencryptHiddenApps(prefs.hiddenIds, nextPin, true);
    return true;
  }

  const generatedFiles = useMemo(
    () => generateAndroidProject(gradle, prefs),
    [gradle, prefs]
  );

  const buildGradleFile = generatedFiles[0];
  const manifestFile = generatedFiles[1];
  const activeAccent =
    ACCENT_SEEDS.find((a) => a.id === prefs.accentId) ?? ACCENT_SEEDS[0];
  const activeWallpaper =
    WALLPAPERS.find((w) => w.id === prefs.wallpaperId) ?? WALLPAPERS[0];

  async function handleExportZip() {
    setExporting(true);
    try {
      const zip = new JSZip();
      for (const file of generatedFiles) {
        zip.file(file.path, file.content);
      }
      const readme = `# ${gradle.appLabel}

Generated Android Studio Compose project for \`${gradle.applicationId}\`.

- compileSdk: ${gradle.compileSdk}
- minSdk: ${gradle.minSdk}
- targetSdk: ${gradle.targetSdk}
- compose-bom: ${gradle.composeBom}
- activity-compose: ${gradle.activityCompose}
- security-crypto: ${gradle.securityCrypto}

Open this folder in Android Studio Ladybug or newer and sync Gradle to build and install.
`;
      zip.file('README.md', readme);

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${gradle.applicationId.split('.').pop() ?? 'jhordanno'}-launcher-android.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900 dark:bg-[#0D1117] dark:text-slate-100 transition-colors duration-200">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#F6F7F9]/90 dark:bg-[#0D1117]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1280px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('simulator')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Jhordanno Launcher
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-teal-700 dark:bg-teal-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={handleExportZip}
            disabled={exporting}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0"
          >
            {exporting ? 'Exporting…' : 'Export Project'}
          </button>
        </div>

        {/* Mobile Nav Strip */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden flex items-center gap-4 px-4 pb-2.5 overflow-x-auto phone-scroll text-xs font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors ${
                  active
                    ? 'border-teal-700 dark:border-teal-400 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'simulator' && (
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Brief + Appearance Studio */}
            <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                    {gradle.applicationId} · API {gradle.compileSdk} · minSdk {gradle.minSdk}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStudioDark((prev) => !prev)}
                    aria-label="Toggle studio theme"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    {studioDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span>{studioDark ? 'Light Studio' : 'Dark Studio'}</span>
                  </button>
                </div>

                <h1
                  className="font-display text-3xl sm:text-[40px] font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-slate-50"
                  style={{ textWrap: 'balance' }}
                >
                  Interactive preview for your Compose launcher.
                </h1>

                <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                  Built directly from your Kotlin DSL configuration with Material 3 theming, an
                  encrypted app vault modeled on{' '}
                  <span className="font-mono text-xs text-slate-800 dark:text-slate-200">
                    security-crypto:{gradle.securityCrypto}
                  </span>
                  , and live Android Studio export.
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1 tabular-nums">
                  <span>Compose BOM {gradle.composeBom}</span>
                  <span aria-hidden="true">·</span>
                  <span>JVM {gradle.jvmTarget}</span>
                  <span aria-hidden="true">·</span>
                  <span>Version {gradle.versionName} ({gradle.versionCode})</span>
                  <span aria-hidden="true">·</span>
                  <span>{prefs.hiddenIds.length} apps in vault</span>
                </div>
              </div>

              <CustomizationPanel
                prefs={prefs}
                onChange={setPrefs}
                onReset={() => setPrefs(DEFAULT_PREFS)}
                onOpenVaultTab={() => setActiveTab('vault')}
                onOpenCodeTab={() => setActiveTab('code')}
              />
            </div>

            {/* Right Column: Live Android Phone Simulator */}
            <div className="lg:col-span-6 flex items-center justify-center order-1 lg:order-2 lg:sticky lg:top-24">
              <PhoneSimulator
                prefs={prefs}
                accent={activeAccent}
                wallpaper={activeWallpaper}
                applicationId={gradle.applicationId}
                versionName={gradle.versionName}
                onHideApp={handleHideApp}
                onUnhideApp={handleUnhideApp}
                onToggleDock={handleToggleDock}
                onMoveHomeApp={handleMoveHomeApp}
                pinChangedOnce={pinChangedOnce}
              />
            </div>
          </div>
        )}

        {activeTab === 'vault' && (
          <VaultCryptoView
            gradle={gradle}
            prefs={prefs}
            record={vaultRecord}
            pinChangedOnce={pinChangedOnce}
            onRotateKey={handleRotateKey}
            onChangePin={handleChangePin}
            onToggleHidden={handleToggleHidden}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onHydrateNotes={setEncryptedNotes}
          />
        )}

        {activeTab === 'code' && (
          <SourceCodeView files={generatedFiles} onExportZip={handleExportZip} />
        )}

        {activeTab === 'gradle' && (
          <GradleConfigView
            config={gradle}
            buildGradleFile={buildGradleFile}
            manifestFile={manifestFile}
            onChange={setGradle}
            onReset={() => setGradle(DEFAULT_GRADLE_CONFIG)}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-5 mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {gradle.namespace} · Jetpack Compose Launcher Studio
          </span>
          <span className="tabular-nums">
            Changes saved locally in browser storage
          </span>
        </div>
      </footer>
    </div>
  );
}
