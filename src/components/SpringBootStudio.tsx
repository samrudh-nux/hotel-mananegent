import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { SPRING_BOOT_FILES, downloadSpringBootZip } from '../data/springBootFiles';

export const SpringBootStudio: React.FC = () => {
  const [selectedId, setSelectedId] = useState(SPRING_BOOT_FILES[0].id);
  const [copied, setCopied] = useState(false);

  const active = SPRING_BOOT_FILES.find((f) => f.id === selectedId) ?? SPRING_BOOT_FILES[0];
  const layers = Array.from(new Set(SPRING_BOOT_FILES.map((f) => f.layer)));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div>
          <p className="text-xs font-medium text-[#B48A3E]">Java Spring Boot + MySQL Deliverable</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-slate-900">
            MVC Source Code, MySQL Scripts & Bootstrap Templates
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Complete Maven project in <span className="font-mono">spring-boot-hms/</span> ready to run locally with MySQL 8 and Java 17.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadSpringBootZip}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Download Spring Boot + MySQL (.zip)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-xl border border-[#E5E0D8] bg-white p-4 space-y-4 max-h-[680px] overflow-y-auto">
          {layers.map((layer) => (
            <div key={layer}>
              <div className="px-2 text-xs font-semibold text-slate-500">{layer}</div>
              <div className="mt-1 space-y-0.5">
                {SPRING_BOOT_FILES.filter((f) => f.layer === layer).map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => setSelectedId(file.id)}
                    className={`w-full text-left rounded-lg px-3 py-1.5 text-xs font-mono transition-colors truncate ${
                      file.id === active.id
                        ? 'bg-[#0F172A] text-white font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {file.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 rounded-xl border border-[#E5E0D8] bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div className="font-mono text-xs font-semibold text-slate-900 truncate">
              spring-boot-hms/{active.path}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="max-h-[620px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            <pre className="whitespace-pre">{active.content}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
