import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, Download, Play, XCircle } from 'lucide-react';
import { JAVA_PROJECT_FILES, downloadJavaProjectZip } from '../data/javaProjectFiles';
import { UnitTestResult, runInBrowserJUnitSuite } from '../engine/hotelOopEngine';

interface SourceAndTestsViewProps {
  activeFileId: string;
  onSelectFile: (id: string) => void;
}

export const SourceAndTestsView: React.FC<SourceAndTestsViewProps> = ({
  activeFileId,
  onSelectFile,
}) => {
  const [copied, setCopied] = useState(false);
  const [testResults, setTestResults] = useState<UnitTestResult[]>(() => runInBrowserJUnitSuite());

  const activeFile =
    JAVA_PROJECT_FILES.find((f) => f.id === activeFileId) ?? JAVA_PROJECT_FILES[0];

  const categories = Array.from(new Set(JAVA_PROJECT_FILES.map((f) => f.category)));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleRunTests = () => {
    setTestResults(runInBrowserJUnitSuite());
  };

  const passedCount = testResults.filter((t) => t.passed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Java Source Code & JUnit 5 Suite</h2>
          <p className="mt-1 text-sm text-slate-600">
            Complete Maven project in <span className="font-mono text-slate-800">java-hms/</span> with JUnit 5 tests, persistence, and documentation.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadJavaProjectZip}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Download Full Project (.zip)
        </button>
      </div>

      {/* JUnit 5 Interactive Runner */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              JUnit 5 Verification — HotelTest.java
            </h3>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums text-emerald-700 font-medium">
                {passedCount}/{testResults.length} passed
              </span>
              <span aria-hidden="true">·</span>
              <span>Executes mirrored assertions against the live OOP engine</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunTests}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5 text-emerald-600" />
            Re-Run HotelTest Suite
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {testResults.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 text-xs">
              <div className="flex items-start gap-3 min-w-0">
                {t.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-mono font-medium text-slate-900">{t.methodName}</div>
                  <div className="mt-0.5 text-slate-600">{t.assertionSummary}</div>
                  {t.error && <div className="mt-1 font-mono text-red-600">{t.error}</div>}
                </div>
              </div>
              <div className="flex items-center gap-3 text-right shrink-0">
                <span className="text-slate-500">{t.oopFocus}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono text-slate-700 tabular-nums">{t.durationMs.toFixed(1)} ms</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* File Tree + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          {categories.map((cat) => (
            <div key={cat}>
              <div className="px-2 text-xs font-semibold text-slate-500">{cat}</div>
              <div className="mt-1.5 space-y-0.5">
                {JAVA_PROJECT_FILES.filter((f) => f.category === cat).map((file) => {
                  const active = file.id === activeFile.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => onSelectFile(file.id)}
                      className={`w-full text-left rounded-lg px-3 py-2 text-xs transition-colors ${
                        active
                          ? 'bg-blue-50 text-blue-800 font-medium'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-mono truncate">{file.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{file.oopConcept}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-slate-900 truncate">
                java-hms/{activeFile.path}
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                <span>{activeFile.oopConcept}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{activeFile.description}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Code'}
            </button>
          </div>

          <div className="max-h-[640px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            <table className="w-full border-collapse">
              <tbody>
                {activeFile.content.split('\n').map((line, i) => (
                  <tr key={i} className="hover:bg-slate-900/60">
                    <td className="select-none pr-4 text-right text-slate-600 tabular-nums align-top w-10">
                      {i + 1}
                    </td>
                    <td className="whitespace-pre text-slate-100">{line}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
