import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { DailyGoals, MaterialYouPalette } from '../types/hydropace';
import { generateGlanceFiles, triggerTextDownload } from '../utils/glanceGenerator';

interface GlanceCodeViewProps {
  goals: DailyGoals;
  palette: MaterialYouPalette;
}

export function GlanceCodeView({ goals, palette }: GlanceCodeViewProps) {
  const files = useMemo(() => generateGlanceFiles(goals, palette), [goals, palette]);
  const [activeFileId, setActiveFileId] = useState(files[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];
  const lines = useMemo(() => activeFile.content.trimEnd().split('\n'), [activeFile.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback copy via textarea
      const el = document.createElement('textarea');
      el.value = activeFile.content;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Native Android Jetpack Glance Code
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525C6B] tabular-nums">
            <span>Synced defaults: +{goals.quickAddMl} ml quick tap</span>
            <span aria-hidden="true">·</span>
            <span>{goals.hydrationGoalMl.toLocaleString()} ml water goal</span>
            <span aria-hidden="true">·</span>
            <span>{goals.stepGoal.toLocaleString()} step goal</span>
            <span aria-hidden="true">·</span>
            <span>Material 3 GlanceTheme ({palette.name})</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] transition-colors cursor-pointer"
          >
            {copiedId === activeFile.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy file</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => triggerTextDownload(activeFile.filename, activeFile.content)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#111827] px-4 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#1F2937] transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* File Tabs + Code Surface */}
      <div className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white">
        {/* File selector bar */}
        <div
          role="tablist"
          aria-label="Jetpack Glance source files"
          className="flex items-center gap-1 overflow-x-auto border-b border-[#E5E7EB] bg-[#F9FAFB] px-4 py-2.5"
        >
          {files.map((file) => {
            const isSelected = file.id === activeFile.id;
            return (
              <button
                key={file.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFileId(file.id)}
                className={`h-9 rounded-lg px-3.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#111827] shadow-xs ring-1 ring-black/5'
                    : 'text-[#525C6B] hover:text-[#111827]'
                }`}
              >
                {file.filename}
              </button>
            );
          })}
        </div>

        {/* File Context Sub-bar */}
        <div className="flex flex-col gap-1 border-b border-[#E5E7EB] px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#374151]">{activeFile.description}</p>
          <span className="font-mono text-[11px] text-[#6B7280] truncate">
            {activeFile.pathHint}
          </span>
        </div>

        {/* Scrollable Code Block */}
        <div className="overflow-x-auto bg-[#0F172A] text-[#E2E8F0] p-5">
          <pre className="font-mono text-[12.5px] leading-6 tabular-nums">
            <code>
              {lines.map((line, index) => (
                <div key={index} className="flex">
                  <span
                    aria-hidden="true"
                    className="mr-5 w-8 shrink-0 select-none text-right text-[#64748B]"
                  >
                    {index + 1}
                  </span>
                  <span className="whitespace-pre">{line || ' '}</span>
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
