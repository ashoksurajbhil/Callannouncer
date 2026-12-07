import { useState } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import {
  ANDROID_PROJECT_FILES,
  buildFullBashSetupScript,
} from '../data/androidProject';

export function AndroidCodeExplorer() {
  const [selectedFileId, setSelectedFileId] = useState<string>('main-activity-java');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedFile =
    ANDROID_PROJECT_FILES.find((f) => f.id === selectedFileId) ||
    ANDROID_PROJECT_FILES[0];

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Clipboard fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const handleDownloadBashScript = () => {
    const script = buildFullBashSetupScript();
    const blob = new Blob([script], { type: 'text/x-shellscript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'setup_call_announcer.sh';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Complete Script Export Bar */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#1A1C1E]">
            Complete Android Studio Project
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Includes the completed <code className="font-mono text-xs text-slate-900">MainActivity.java</code>,{' '}
            <code className="font-mono text-xs text-slate-900">CallReceiver.java</code>, and{' '}
            <code className="font-mono text-xs text-slate-900">AnnouncerService.java</code> targeting Android 14 (SDK 34) with Hindi &amp; English TTS, caller photo lookup, overlay popup, and custom ringtone support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => copyText(buildFullBashSetupScript(), 'full-script')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedId === 'full-script' ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Copied Script</span>
              </>
            ) : (
              <>
                <Terminal className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span>Copy Full .sh Script</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadBashScript}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download setup_call_announcer.sh</span>
          </button>
        </div>
      </section>

      {/* Explorer Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* File Tree */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-semibold text-slate-500">
            Project Files ({ANDROID_PROJECT_FILES.length})
          </div>
          {ANDROID_PROJECT_FILES.map((file) => {
            const active = file.id === selectedFile.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedFileId(file.id)}
                className={`w-full min-h-[48px] px-3 py-2.5 rounded-xl text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-50 text-sky-900'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <FileCode2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    active ? 'text-sky-600' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{file.filename}</div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">
                    {file.path}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* File Viewer */}
        <div className="lg:col-span-8 bg-[#0F172A] text-slate-100 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-mono font-semibold text-white truncate">
                {selectedFile.path}
              </div>
              <div className="text-xs text-slate-400 truncate mt-0.5">
                {selectedFile.description}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText(selectedFile.content, selectedFile.id)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === selectedFile.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy File</span>
                </>
              )}
            </button>
          </div>

          <div className="p-5 overflow-x-auto max-h-[620px] overflow-y-auto">
            <pre className="text-xs leading-relaxed font-mono text-slate-200 whitespace-pre">
              <code>{selectedFile.content}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
