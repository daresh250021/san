import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { JDBC_MYSQL_ARTIFACTS } from '../lib/jdbcExport';

export function JdbcExportSection() {
  const [activeId, setActiveId] = useState(JDBC_MYSQL_ARTIFACTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeArtifact =
    JDBC_MYSQL_ARTIFACTS.find((a) => a.id === activeId) ?? JDBC_MYSQL_ARTIFACTS[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeArtifact.code);
    setCopiedId(activeArtifact.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([activeArtifact.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeArtifact.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="jdbc-export" className="max-w-[1200px] mx-auto px-6 py-10 md:py-12 space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
          Java JDBC + MySQL Reference Code &amp; Schema Export
        </h2>
        <p className="text-sm text-[#475569] max-w-2xl">
          Complete Java <span className="font-mono text-xs text-[#0F172A]">HashMap&lt;String, VehicleRecord&gt;</span>{' '}
          and <span className="font-mono text-xs text-[#0F172A]">PreparedStatement</span> JDBC source files
          paired with the MySQL 8 DDL schema for running locally with <span className="font-mono text-xs">mysql-connector-j</span>.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        {/* File Switcher Tabs + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <div role="tablist" className="flex flex-wrap items-center gap-1.5">
            {JDBC_MYSQL_ARTIFACTS.map((artifact) => (
              <button
                key={artifact.id}
                type="button"
                role="tab"
                aria-selected={artifact.id === activeArtifact.id}
                onClick={() => setActiveId(artifact.id)}
                className={`px-3 py-1.5 font-mono text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  artifact.id === activeArtifact.id
                    ? 'bg-white text-[#1D4ED8] border border-[#CBD5E1]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {artifact.filename}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
            >
              {copiedId === activeArtifact.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy File
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download {activeArtifact.filename}
            </button>
          </div>
        </div>

        {/* File Context Bar */}
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] text-xs text-[#475569] flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#0F172A]">{activeArtifact.title}</span>
          <span>{activeArtifact.description}</span>
        </div>

        {/* Source Code Viewer */}
        <pre className="p-5 overflow-x-auto bg-[#0F172A] text-[#E2E8F0] font-mono text-xs leading-relaxed">
          <code>{activeArtifact.code}</code>
        </pre>
      </div>
    </section>
  );
}
