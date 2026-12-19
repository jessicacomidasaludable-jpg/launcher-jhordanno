import { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import type {
  EncryptedVaultRecord,
  GradleConfig,
  LauncherPrefs,
  VaultPayload,
} from '../types/launcher';
import { APP_CATALOG, DEFAULT_VAULT_PIN } from '../data/defaults';
import { decryptVaultRecord, verifyStoredPin } from '../lib/vaultCrypto';
import { AppIcon } from './AppIcon';

interface VaultCryptoViewProps {
  gradle: GradleConfig;
  prefs: LauncherPrefs;
  record: EncryptedVaultRecord | null;
  pinChangedOnce: boolean;
  onRotateKey: (pin: string) => Promise<void>;
  onChangePin: (currentPin: string, nextPin: string) => Promise<boolean>;
  onToggleHidden: (appId: string) => void;
  onSaveNote: (key: string, value: string, pin: string) => Promise<void>;
  onDeleteNote: (key: string, pin: string) => Promise<void>;
  onHydrateNotes: (notesMap: Record<string, string>) => void;
}

export function VaultCryptoView({
  gradle,
  prefs,
  record,
  pinChangedOnce,
  onRotateKey,
  onChangePin,
  onToggleHidden,
  onSaveNote,
  onDeleteNote,
  onHydrateNotes,
}: VaultCryptoViewProps) {
  const [testPin, setTestPin] = useState('');
  const [decrypted, setDecrypted] = useState<VaultPayload | null>(null);
  const [decryptError, setDecryptError] = useState<string | null>(null);
  const [activePin, setActivePin] = useState<string | null>(null);

  const [newPin, setNewPin] = useState('');
  const [pinStatus, setPinStatus] = useState<string | null>(null);
  const [pinStatusOk, setPinStatusOk] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [copiedCipher, setCopiedCipher] = useState(false);
  const [noteKey, setNoteKey] = useState('');
  const [noteValue, setNoteValue] = useState('');
  const [noteLookupKey, setNoteLookupKey] = useState('');
  const [noteLookupResult, setNoteLookupResult] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  const hiddenSet = new Set(prefs.hiddenIds);

  async function handleTestDecrypt(e: React.FormEvent) {
    e.preventDefault();
    if (!record) return;
    setDecryptError(null);
    setDecrypted(null);

    try {
      const ok = await verifyStoredPin(testPin);
      if (!ok) {
        setDecryptError('PIN does not match stored SHA-256 hash.');
        return;
      }
      const payload = await decryptVaultRecord(record, testPin);
      setDecrypted(payload);
      setActivePin(testPin);
      const hydrated = payload.notesMap ?? {};
      setNotesMap(hydrated);
      onHydrateNotes(hydrated);
    } catch {
      setDecryptError('AES-GCM authentication failed with the provided PIN.');
    }
  }

  async function handleSaveNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    const k = noteKey.trim();
    if (!k) return;
    if (!activePin) {
      setDecryptError('Unlock the vault with your PIN first to write encrypted notes.');
      return;
    }
    await onSaveNote(k, noteValue, activePin);
    setNotesMap((prev) => ({ ...prev, [k]: noteValue }));
    setNoteLookupKey(k);
    setNoteLookupResult(noteValue);
    setNoteKey('');
    setNoteValue('');
  }

  async function handleDeleteNoteItem(k: string) {
    if (!activePin) return;
    await onDeleteNote(k, activePin);
    setNotesMap((prev) => {
      const next = { ...prev };
      delete next[k];
      return next;
    });
    if (noteLookupKey === k) setNoteLookupResult(null);
  }

  async function handleRotate() {
    if (!activePin) {
      setDecryptError('Decrypt the vault with your PIN first to rotate the key.');
      return;
    }
    setRotating(true);
    try {
      await onRotateKey(activePin);
      setDecryptError(null);
    } finally {
      setRotating(false);
    }
  }

  async function handlePinChange(e: React.FormEvent) {
    e.preventDefault();
    setPinStatus(null);
    const current = activePin ?? testPin;
    if (!/^\d{4}$/.test(newPin)) {
      setPinStatusOk(false);
      setPinStatus('New PIN must be exactly 4 digits.');
      return;
    }
    if (!current || !/^\d{4}$/.test(current)) {
      setPinStatusOk(false);
      setPinStatus('Unlock the vault above with your current 4-digit PIN first.');
      return;
    }
    const ok = await onChangePin(current, newPin);
    if (ok) {
      setActivePin(newPin);
      setTestPin(newPin);
      setNewPin('');
      setPinStatusOk(true);
      setPinStatus('Vault PIN updated and payload re-encrypted.');
    } else {
      setPinStatusOk(false);
      setPinStatus('Current PIN verification failed.');
    }
  }

  async function copyCiphertext() {
    if (!record) return;
    await navigator.clipboard.writeText(record.ciphertextBase64);
    setCopiedCipher(true);
    window.setTimeout(() => setCopiedCipher(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Encrypted Vault Storage
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Live browser simulation of{' '}
            <span className="font-mono text-xs text-slate-900 dark:text-slate-200">
              androidx.security:security-crypto:{gradle.securityCrypto}
            </span>{' '}
            using Web Crypto AES-256-GCM and PBKDF2-SHA256 to protect hidden launcher packages.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          Prefs <span className="font-mono">jhordanno_secure_prefs</span> · minSdk {gradle.minSdk}
        </div>
      </div>

      {/* Android Key-Scheme Compatibility Note */}
      <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
        <span className="font-semibold">Compile fix applied in LocalEncryptionManager.kt:</span>{' '}
        <span className="font-mono">PrefKeyEncryptionScheme</span> requires deterministic{' '}
        <span className="font-mono font-semibold">AES256_SIV</span> (only values use{' '}
        <span className="font-mono">AES256_GCM</span>). Your exported class has been updated so it compiles cleanly in Android Studio.
      </div>

      {/* Main Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Ciphertext Record & Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Persisted Ciphertext Payload
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {record
                    ? `Revision ${record.version} · Rotations ${record.keyRotationCount} · ${new Date(record.updatedAt).toLocaleTimeString()}`
                    : 'Initializing encrypted record…'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRotate}
                disabled={rotating || !activePin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
                <span>Rotate Key</span>
              </button>
            </div>

            {record && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Cipher Scheme</div>
                    <div className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {record.cipherScheme}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Key Derivation</div>
                    <div className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {record.keyDerivation}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Iterations</div>
                    <div className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {record.iterations.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-1">Salt (Base64, 16 bytes)</div>
                    <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 break-all text-slate-800 dark:text-slate-200">
                      {record.saltBase64}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-1">IV / Nonce (Base64, 12 bytes)</div>
                    <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 break-all text-slate-800 dark:text-slate-200">
                      {record.ivBase64}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      AES-256-GCM Ciphertext (Base64)
                    </span>
                    <button
                      type="button"
                      onClick={copyCiphertext}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:opacity-80"
                    >
                      {copiedCipher ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCipher ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-[11px] leading-relaxed bg-slate-950 text-slate-200 rounded-xl p-3.5 break-all max-h-36 overflow-y-auto studio-scroll">
                    {record.ciphertextBase64}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Decrypt Inspector & PIN Change */}
          <div className="grid sm:grid-cols-2 gap-6">
            <form
              onSubmit={handleTestDecrypt}
              className="bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                {decrypted ? (
                  <Unlock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                )}
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Test Decrypt
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter your 4-digit PIN
                {!pinChangedOnce ? ` (default ${DEFAULT_VAULT_PIN})` : ''} to unwrap the stored JSON.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={testPin}
                  onChange={(e) => setTestPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="4-digit PIN"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums outline-none focus:border-teal-600 dark:focus:border-teal-400"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-medium bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 whitespace-nowrap"
                >
                  Decrypt
                </button>
              </div>
              {decryptError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{decryptError}</p>
              )}
              {decrypted && (
                <pre className="text-[11px] font-mono bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3 overflow-x-auto text-slate-800 dark:text-slate-200">
                  {JSON.stringify(decrypted, null, 2)}
                </pre>
              )}
            </form>

            <form
              onSubmit={handlePinChange}
              className="bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Change Vault PIN
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Re-derives a new AES-256 key and re-encrypts the hidden package list immediately.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="New 4-digit PIN"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums outline-none focus:border-teal-600 dark:focus:border-teal-400"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Update
                </button>
              </div>
              {pinStatus && (
                <p
                  className={`text-xs ${
                    pinStatusOk
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {pinStatus}
                </p>
              )}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {gradle.minSdk >= 23
                    ? `SDK ${gradle.minSdk} satisfies security-crypto requirement (API 23+).`
                    : `Warning: security-crypto requires minSdk 23 or higher.`}
                </span>
              </div>
            </form>
          </div>
        </div>

        {/* Right: Hidden App Assignment Table */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 pb-4 mb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                App Visibility & Vault List
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {prefs.hiddenIds.length} encrypted in vault · {APP_CATALOG.length - prefs.hiddenIds.length} visible
              </p>
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto studio-scroll divide-y divide-slate-100 dark:divide-slate-800/80 pr-1">
            {APP_CATALOG.map((app) => {
              const hidden = hiddenSet.has(app.id);
              return (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AppIcon app={app} shape={prefs.iconShape} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {app.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {app.packageName}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleHidden(app.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      hidden
                        ? 'border-teal-600/30 dark:border-teal-400/30 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{hidden ? 'Restore' : 'Hide'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* LocalEncryptionManager.kt Live Note Sandbox */}
      <div className="bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              LocalEncryptionManager · Secure Notes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Test <span className="font-mono">saveNote(key, value)</span> and{' '}
              <span className="font-mono">getNote(key)</span> against your live encrypted{' '}
              <span className="font-mono">jhordanno_secure_prefs</span> store.
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {activePin ? `${Object.keys(notesMap).length} notes unlocked` : 'Decrypt vault above to unlock notes'}
          </span>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveNoteSubmit} className="lg:col-span-5 space-y-3">
            <input
              type="text"
              value={noteKey}
              onChange={(e) => setNoteKey(e.target.value)}
              placeholder='Note key (e.g. "wifi_pin")'
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-mono outline-none focus:border-teal-600 dark:focus:border-teal-400"
            />
            <textarea
              rows={3}
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Secret note value to encrypt…"
              className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-xs outline-none focus:border-teal-600 dark:focus:border-teal-400 resize-none"
            />
            <button
              type="submit"
              disabled={!activePin || !noteKey.trim()}
              className="w-full h-9 rounded-lg text-xs font-medium bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
            >
              saveNote(key, value)
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={noteLookupKey}
                onChange={(e) => setNoteLookupKey(e.target.value)}
                placeholder='Lookup via getNote("key")'
                className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-mono outline-none focus:border-teal-600 dark:focus:border-teal-400"
              />
              <button
                type="button"
                disabled={!activePin || !noteLookupKey.trim()}
                onClick={() => setNoteLookupResult(notesMap[noteLookupKey.trim()] ?? '')}
                className="h-9 px-4 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap"
              >
                getNote()
              </button>
            </div>
            {noteLookupResult !== null && (
              <div className="text-xs font-mono bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200">
                {noteLookupResult === '' ? '"" (empty string — key not found)' : `"${noteLookupResult}"`}
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto studio-scroll">
              {Object.entries(notesMap).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{k}</span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="text-slate-600 dark:text-slate-400 truncate">{v}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNoteItem(k)}
                    className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:opacity-80 shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {activePin && Object.keys(notesMap).length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  No encrypted notes saved yet. Add a key and value on the left to encrypt it.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
