import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { Button } from '../primitives/Button';
import { JasujaLogo } from '../primitives/JasujaLogo';

export interface PdfReportKpi {
  label: string;
  value: string;
  sublabel?: string;
}

export interface PdfReportTable {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface PdfReportSection {
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface PdfReportModalProps {
  open: boolean;
  onClose: () => void;
  reportTitle: string;
  reportSubtitle: string;
  preparedFor: string;
  roleTitle: string;
  scopeLabel: string;
  kpis: PdfReportKpi[];
  sections: PdfReportSection[];
  tables?: PdfReportTable[];
}

export function PdfReportModal({
  open,
  onClose,
  reportTitle,
  reportSubtitle,
  preparedFor,
  roleTitle,
  scopeLabel,
  kpis,
  sections,
  tables = [],
}: PdfReportModalProps) {
  const [enabledSections, setEnabledSections] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) return;
    const next: Record<string, boolean> = {};
    sections.forEach((s) => {
      next[s.id] = true;
    });
    setEnabledSections(next);
  }, [open, sections]);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add('jasuja-pdf-modal-open');
    return () => {
      document.body.classList.remove('jasuja-pdf-modal-open');
    };
  }, [open]);

  if (!open) return null;

  const generatedStamp = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  const toggleSection = (id: string) => {
    setEnabledSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return createPortal(
    <div
      className="pdf-modal-overlay fixed inset-0 z-50 bg-[#0F172A]/45 flex items-start justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-report-modal-title"
    >
      <div className="pdf-report-container w-full max-w-4xl bg-white rounded-[16px] border border-[#E2E8F0] shadow-xl overflow-hidden my-auto">
        {/* Interactive Modal Toolbar (Hidden in Print) */}
        <div className="no-print px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id="pdf-report-modal-title"
              className="font-display text-base font-semibold text-[#0F172A]"
            >
              Executive Summary PDF Preview
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Select sections to include, then choose &ldquo;Save as PDF&rdquo; in your browser
              print dialog.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={handlePrintPdf}
            >
              Print / Save PDF
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<X className="w-4 h-4" />}
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>

        {/* Section Toggle Strip (Hidden in Print) */}
        {sections.length > 0 && (
          <div className="no-print px-5 py-3 border-b border-[#E2E8F0] bg-white flex flex-wrap items-center gap-4 text-xs">
            <span className="font-medium text-[#64748B]">Include visual sections:</span>
            {sections.map((sec) => (
              <label
                key={sec.id}
                className="inline-flex items-center gap-2 text-[#0F172A] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={enabledSections[sec.id] ?? true}
                  onChange={() => toggleSection(sec.id)}
                  className="rounded border-[#CBD5E1] text-[#047857] focus:ring-[#047857]"
                />
                <span>{sec.label}</span>
              </label>
            ))}
          </div>
        )}

        {/* Printable Document Sheet */}
        <div className="pdf-report-sheet p-6 sm:p-8 space-y-6 bg-white">
          {/* Executive Masthead */}
          <div className="pb-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <JasujaLogo size="sm" />
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0F172A]">
                  {reportTitle}
                </h1>
                <p className="text-xs text-[#475569] mt-0.5">{reportSubtitle}</p>
              </div>
            </div>

            <div className="text-xs text-[#475569] sm:text-right space-y-1 shrink-0">
              <p className="font-semibold text-[#0F172A]">{preparedFor}</p>
              <p>{roleTitle}</p>
              <p>Scope: {scopeLabel}</p>
              <p className="font-mono-num text-[11px] text-[#64748B]">
                Generated {generatedStamp} · {BRAND.city}
              </p>
            </div>
          </div>

          {/* KPI Summary Grid */}
          <section className="print-avoid-break space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#0F172A]">
              Executive Summary Metrics
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-[10px] border border-[#E2E8F0] p-3 bg-[#F8FAFC]/60"
                >
                  <p className="text-[11px] text-[#64748B]">{kpi.label}</p>
                  <p className="font-mono-num text-base font-semibold text-[#0F172A] mt-1">
                    {kpi.value}
                  </p>
                  {kpi.sublabel && (
                    <p className="text-[10px] text-[#64748B] mt-0.5">{kpi.sublabel}</p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Visual Chart Sections */}
          {sections
            .filter((sec) => enabledSections[sec.id] ?? true)
            .map((sec) => (
              <section
                key={sec.id}
                className="print-avoid-break rounded-[12px] border border-[#E2E8F0] p-4 space-y-3"
              >
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">{sec.label}</h3>
                <div>{sec.content}</div>
              </section>
            ))}

          {/* Structured Data Tables */}
          {tables.map((tbl) => (
            <section key={tbl.title} className="print-avoid-break space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">{tbl.title}</h3>
              <div className="overflow-x-auto rounded-[10px] border border-[#E2E8F0]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                      {tbl.columns.map((col, idx) => (
                        <th
                          key={col}
                          className={`px-3 py-2 font-semibold ${
                            idx === tbl.columns.length - 1 ? 'text-right' : 'text-left'
                          }`}
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="text-[#0F172A]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3 py-2 ${
                              cIdx === row.length - 1 ? 'text-right font-mono-num font-medium' : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          {/* Quiet Print Footer */}
          <footer className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-[11px] text-[#64748B]">
            <span>
              {BRAND.name} · Executive Property & Asset Management Report
            </span>
            <span>Confidential · Internal Portfolio Summary</span>
          </footer>
        </div>
      </div>
    </div>,
    document.body
  );
}
