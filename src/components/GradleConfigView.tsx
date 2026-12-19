import { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, RotateCcw } from 'lucide-react';
import type { GeneratedFile, GradleConfig } from '../types/launcher';

interface GradleConfigViewProps {
  config: GradleConfig;
  buildGradleFile: GeneratedFile;
  manifestFile: GeneratedFile;
  onChange: (next: GradleConfig) => void;
  onReset: () => void;
}

const PKG_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

export function GradleConfigView({
  config,
  buildGradleFile,
  manifestFile,
  onChange,
  onReset,
}: GradleConfigViewProps) {
  const [copied, setCopied] = useState(false);
  const [previewTab, setPreviewTab] = useState<'gradle' | 'manifest'>('manifest');

  function update<K extends keyof GradleConfig>(key: K, value: GradleConfig[K]) {
    onChange({ ...config, [key]: value });
  }

  const warnings: string[] = [];
  if (!PKG_REGEX.test(config.namespace)) {
    warnings.push('Namespace should be a lowercase reverse-domain package (e.g. com.jhordanno.launcher).');
  }
  if (!PKG_REGEX.test(config.applicationId)) {
    warnings.push('Application ID should be a valid lowercase reverse-domain identifier.');
  }
  if (!config.appLabel.trim()) {
    warnings.push('App label cannot be empty in AndroidManifest.xml.');
  }
  if (config.minSdk < 23) {
    warnings.push('androidx.security:security-crypto requires minSdk 23 or higher.');
  }
  if (config.targetSdk > config.compileSdk) {
    warnings.push('targetSdk should not exceed compileSdk.');
  }
  if (config.minSdk > config.targetSdk) {
    warnings.push('minSdk cannot be greater than targetSdk.');
  }

  const activePreviewFile = previewTab === 'manifest' ? manifestFile : buildGradleFile;

  async function copyActiveFile() {
    await navigator.clipboard.writeText(activePreviewFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Gradle & Manifest Config
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Synced to your pasted Gradle snippet and <span className="font-mono text-xs text-slate-800 dark:text-slate-200">AndroidManifest.xml</span>.
            Adjust SDK levels, dependencies, or launcher label to regenerate the project.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore Original Snippets</span>
        </button>
      </div>

      {/* Validation Banner */}
      <div
        className={`rounded-xl border px-4 py-3 text-xs flex items-start gap-2.5 ${
          warnings.length === 0
            ? 'border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/35 text-teal-900 dark:text-teal-200'
            : 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
        }`}
      >
        {warnings.length === 0 ? (
          <>
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-teal-600 dark:text-teal-400" />
            <span>
              Valid for Android 15 (API {config.compileSdk}) · Label "{config.appLabel}" · Home intent filter configured.
            </span>
          </>
        ) : (
          <>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              {warnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Editable Form */}
        <div className="lg:col-span-6 bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Module Identity & Manifest
          </h2>

          <FieldLabel label="App Label (android:label)">
            <input
              type="text"
              value={config.appLabel}
              onChange={(e) => update('appLabel', e.target.value)}
              className={inputClass}
            />
          </FieldLabel>

          <div className="grid sm:grid-cols-2 gap-4">
            <FieldLabel label="Namespace">
              <input
                type="text"
                value={config.namespace}
                onChange={(e) => update('namespace', e.target.value.trim())}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Application ID">
              <input
                type="text"
                value={config.applicationId}
                onChange={(e) => update('applicationId', e.target.value.trim())}
                className={inputClass}
              />
            </FieldLabel>
          </div>

          <label className="flex items-center justify-between gap-4 cursor-pointer py-0.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Include <span className="font-mono text-[11px]">LAUNCHER</span> category in MainActivity
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={config.includeLauncherCategory}
              onClick={() => update('includeLauncherCategory', !config.includeLauncherCategory)}
              className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${
                config.includeLauncherCategory
                  ? 'bg-teal-700 dark:bg-teal-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  config.includeLauncherCategory ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </label>

          <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <FieldLabel label="compileSdk">
              <input
                type="number"
                value={config.compileSdk}
                onChange={(e) => update('compileSdk', Number(e.target.value) || 35)}
                className={`${inputClass} tabular-nums`}
              />
            </FieldLabel>
            <FieldLabel label="minSdk">
              <input
                type="number"
                value={config.minSdk}
                onChange={(e) => update('minSdk', Number(e.target.value) || 21)}
                className={`${inputClass} tabular-nums`}
              />
            </FieldLabel>
            <FieldLabel label="targetSdk">
              <input
                type="number"
                value={config.targetSdk}
                onChange={(e) => update('targetSdk', Number(e.target.value) || 35)}
                className={`${inputClass} tabular-nums`}
              />
            </FieldLabel>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <FieldLabel label="versionCode">
              <input
                type="number"
                min={1}
                value={config.versionCode}
                onChange={(e) => update('versionCode', Math.max(1, Number(e.target.value) || 1))}
                className={`${inputClass} tabular-nums`}
              />
            </FieldLabel>
            <FieldLabel label="versionName">
              <input
                type="text"
                value={config.versionName}
                onChange={(e) => update('versionName', e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </FieldLabel>
            <FieldLabel label="JVM Target">
              <select
                value={config.jvmTarget}
                onChange={(e) => update('jvmTarget', e.target.value)}
                className={inputClass}
              >
                <option value="17">17</option>
                <option value="21">21</option>
                <option value="11">11</option>
              </select>
            </FieldLabel>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Dependencies & Toolchain
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <FieldLabel label="Compose BOM">
                <input
                  type="text"
                  value={config.composeBom}
                  onChange={(e) => update('composeBom', e.target.value.trim())}
                  className={`${inputClass} tabular-nums`}
                />
              </FieldLabel>
              <FieldLabel label="activity-compose">
                <input
                  type="text"
                  value={config.activityCompose}
                  onChange={(e) => update('activityCompose', e.target.value.trim())}
                  className={`${inputClass} tabular-nums`}
                />
              </FieldLabel>
              <FieldLabel label="security-crypto">
                <input
                  type="text"
                  value={config.securityCrypto}
                  onChange={(e) => update('securityCrypto', e.target.value.trim())}
                  className={`${inputClass} tabular-nums`}
                />
              </FieldLabel>
              <FieldLabel label="Kotlin Version">
                <input
                  type="text"
                  value={config.kotlinVersion}
                  onChange={(e) => update('kotlinVersion', e.target.value.trim())}
                  className={`${inputClass} tabular-nums`}
                />
              </FieldLabel>
            </div>
          </div>
        </div>

        {/* Live Preview: Manifest / Gradle */}
        <div className="lg:col-span-6 bg-[#0D1117] border border-slate-800 rounded-2xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 bg-[#131922]">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900">
              <button
                type="button"
                onClick={() => setPreviewTab('manifest')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors whitespace-nowrap ${
                  previewTab === 'manifest'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                AndroidManifest.xml
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('gradle')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors whitespace-nowrap ${
                  previewTab === 'gradle'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                build.gradle.kts
              </button>
            </div>
            <button
              type="button"
              onClick={copyActiveFile}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 overflow-auto studio-scroll text-[12px] leading-[1.65] font-mono text-slate-200 max-h-[540px]">
            {activePreviewFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
}

const inputClass =
  'w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-xs font-mono text-slate-900 dark:text-slate-100 outline-none focus:border-teal-600 dark:focus:border-teal-400 transition-colors';

function FieldLabel({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
        {label}
      </span>
      {children}
    </label>
  );
}
