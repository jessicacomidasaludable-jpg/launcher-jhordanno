import { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import type { GeneratedFile } from '../types/launcher';
import { LauncherIconMark } from './LauncherIconMark';

interface SourceCodeViewProps {
  files: GeneratedFile[];
  onExportZip: () => void;
}

export function SourceCodeView({ files, onExportZip }: SourceCodeViewProps) {
  const [selectedPath, setSelectedPath] = useState(files[0]?.path ?? '');
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  async function handleCopy() {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadFile() {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() ?? 'file.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  const lines = activeFile ? activeFile.content.replace(/\n$/, '').split('\n') : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Kotlin & Compose Source
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Every file below updates automatically from your Gradle settings, Material 3 accent seed,
            icon shape, grid columns, and encrypted vault package list.
          </p>
        </div>
        <button
          type="button"
          onClick={onExportZip}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Android Project (.zip)</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* File Tree */}
        <aside className="lg:col-span-4 bg-white dark:bg-[#131820] border border-slate-200 dark:border-slate-800 rounded-2xl p-3">
          <div className="px-2.5 pt-1 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Project Files ({files.length})
          </div>
          <div className="space-y-0.5">
            {files.map((file) => {
              const active = activeFile?.path === file.path;
              const shortName = file.path.split('/').pop() ?? file.path;
              const folder = file.path.includes('/')
                ? file.path.slice(0, file.path.lastIndexOf('/'))
                : 'root';
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left flex items-start gap-2.5 px-2.5 py-2 rounded-xl transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-teal-500/15 dark:text-teal-200'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <FileCode2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      active ? 'text-teal-300 dark:text-teal-400' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-medium truncate">{shortName}</div>
                    <div
                      className={`text-[10.5px] font-mono truncate ${
                        active ? 'text-slate-300 dark:text-teal-300/75' : 'text-slate-400'
                      }`}
                    >
                      {folder}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Code Viewer */}
        {activeFile && (
          <div className="lg:col-span-8 bg-[#0D1117] border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-[#131922]">
              <div className="min-w-0">
                <div className="text-xs font-mono font-medium text-slate-100 truncate">
                  {activeFile.path}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{activeFile.summary}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  <span>Save File</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {activeFile.path.includes('ic_launcher') && (
              <div className="flex flex-wrap items-center gap-6 px-5 py-4 border-b border-slate-800 bg-[#0B0F14]">
                <div className="flex items-center gap-2.5">
                  <LauncherIconMark shape="squircle" size={52} />
                  <span className="text-[11px] text-slate-400">Squircle</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <LauncherIconMark shape="circle" size={52} />
                  <span className="text-[11px] text-slate-400">Circle</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <LauncherIconMark shape="rounded" size={52} showSafeZone />
                  <span className="text-[11px] text-slate-400">72dp Safe Zone</span>
                </div>
              </div>
            )}

            <div className="overflow-auto studio-scroll max-h-[580px] p-4">
              <table className="w-full border-collapse font-mono text-[12px] leading-[1.65] text-slate-200">
                <tbody>
                  {lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.03]">
                      <td className="select-none text-right pr-4 text-slate-600 tabular-nums align-top w-10">
                        {idx + 1}
                      </td>
                      <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
