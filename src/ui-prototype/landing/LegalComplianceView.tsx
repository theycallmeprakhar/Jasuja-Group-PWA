import React, { useEffect } from 'react';
import { ArrowLeft, Mail, Phone, Printer, ShieldCheck } from 'lucide-react';
import {
  COMPLIANCE_CONTACT,
  COMPLIANCE_DOCUMENTS,
  CompliancePageSlug,
  getComplianceDocument,
} from '../../config/compliancePages';
import { Button } from '../primitives/Button';
import { JasujaLogo } from '../primitives/JasujaLogo';

export interface LegalComplianceViewProps {
  activeSlug: CompliancePageSlug;
  onSelectSlug: (slug: CompliancePageSlug) => void;
  onBackLanding: () => void;
  onGoLogin: () => void;
}

export function LegalComplianceView({
  activeSlug,
  onSelectSlug,
  onBackLanding,
  onGoLogin,
}: LegalComplianceViewProps) {
  const doc = getComplianceDocument(activeSlug);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  }, [activeSlug]);

  const dataProtectionDocs = COMPLIANCE_DOCUMENTS.filter((d) => d.group === 'data-protection');
  const governanceDocs = COMPLIANCE_DOCUMENTS.filter((d) => d.group === 'real-estate-governance');

  return (
    <div className="min-h-screen workspace-ambient-bg text-[#0F172A] flex flex-col">
      {/* Floating Frosted Top Bar (Hidden on Print) */}
      <div className="sticky top-0 z-40 px-4 sm:px-6 pt-3 print:hidden">
        <header className="max-w-7xl mx-auto h-15 rounded-[16px] bg-white/80 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.06] shadow-[0_6px_24px_-10px_rgba(30,41,59,0.10)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackLanding}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#475569] hover:text-[#047857] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back to Landing</span>
            </button>
            <span className="h-4 w-px bg-slate-200 hidden sm:inline-block shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={onBackLanding}
              className="hidden sm:inline-flex items-center cursor-pointer whitespace-nowrap shrink-0"
            >
              <JasujaLogo size="sm" />
            </button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Printer className="w-3.5 h-3.5" />}
              onClick={() => window.print()}
            >
              Print / PDF
            </Button>
            <Button variant="primary" size="sm" onClick={onGoLogin}>
              Sign In
            </Button>
          </div>
        </header>
      </div>

      {/* Main 2-Column Legal Reader Layout */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8 pb-16 flex-1">
        {/* Mobile Document Switcher */}
        <div className="lg:hidden mb-5 print:hidden">
          <label
            htmlFor="compliance-doc-select"
            className="block text-xs font-medium text-[#475569] mb-1.5"
          >
            Select Statutory &amp; Compliance Document
          </label>
          <select
            id="compliance-doc-select"
            value={activeSlug}
            onChange={(e) => onSelectSlug(e.target.value as CompliancePageSlug)}
            className="w-full h-11 rounded-[12px] bg-white/90 border border-[#D3E0D9] px-3.5 text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#059669]/25 focus:border-[#059669]"
          >
            {COMPLIANCE_DOCUMENTS.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.navLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Sticky Frosted Compliance Index Rail */}
          <aside
            aria-label="Statutory compliance pages"
            className="hidden lg:block lg:col-span-3 sticky top-24 print:hidden"
          >
            <div className="rounded-[18px] bg-white/78 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.06] shadow-[0_8px_28px_-14px_rgba(30,41,59,0.12)] p-4 space-y-5">
              <div>
                <p className="px-2.5 text-xs font-semibold text-[#64748B] mb-2">
                  Data Protection &amp; Privacy
                </p>
                <nav className="space-y-1">
                  {dataProtectionDocs.map((item) => {
                    const isActive = item.slug === activeSlug;
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => onSelectSlug(item.slug)}
                        className={`w-full text-left px-3 py-2 rounded-[10px] text-[13.5px] transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                            : 'text-[#334155] hover:bg-slate-100/80 hover:text-[#047857] font-medium'
                        }`}
                      >
                        {item.navLabel}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-slate-200/75">
                <p className="px-2.5 text-xs font-semibold text-[#64748B] mb-2">
                  Real Estate &amp; Governance
                </p>
                <nav className="space-y-1">
                  {governanceDocs.map((item) => {
                    const isActive = item.slug === activeSlug;
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => onSelectSlug(item.slug)}
                        className={`w-full text-left px-3 py-2 rounded-[10px] text-[13.5px] transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#ECFDF5] text-[#047857] font-semibold'
                            : 'text-[#334155] hover:bg-slate-100/80 hover:text-[#047857] font-medium'
                        }`}
                      >
                        {item.navLabel}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-slate-200/75 px-2.5 space-y-1.5 text-xs text-[#64748B]">
                <p className="font-semibold text-[#0F172A]">Grievance &amp; DPDP Desk</p>
                <p className="leading-relaxed">{COMPLIANCE_CONTACT.grievanceOfficer}</p>
                <a
                  href={`mailto:${COMPLIANCE_CONTACT.grievanceEmail}`}
                  className="inline-flex items-center gap-1.5 text-[#059669] hover:text-[#047857] font-medium pt-0.5"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{COMPLIANCE_CONTACT.grievanceEmail}</span>
                </a>
              </div>
            </div>
          </aside>

          {/* Right Editorial Legal Document Container */}
          <article className="lg:col-span-9 rounded-[22px] bg-white/88 backdrop-blur-xl border border-white/95 ring-1 ring-slate-900/[0.06] shadow-[0_10px_32px_-16px_rgba(30,41,59,0.12)] p-6 sm:p-10 print:shadow-none print:border-0 print:p-0 print:bg-white">
            {/* Clean Unboxed Statutory Metadata Line (Zero Pills) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#047857]">
              <span>{COMPLIANCE_CONTACT.entityName}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-[#475569]">{doc.statuteRef}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-[#64748B] font-mono tabular-nums">{doc.effectiveDate}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-[34px] font-semibold tracking-tight text-[#0F172A] mt-3 leading-[1.18] text-balance">
              {doc.title}
            </h1>

            <p className="text-[15.5px] text-[#475569] leading-[1.65] mt-4 max-w-[72ch]">
              {doc.summary}
            </p>

            {/* Structured Numbered Legal Clauses */}
            <div className="mt-8 pt-8 border-t border-slate-200/80 space-y-8">
              {doc.sections.map((section) => (
                <section key={section.number} className="space-y-3.5">
                  <h2 className="font-display text-lg sm:text-[19px] font-semibold text-[#0F172A] tracking-tight">
                    <span className="text-[#059669] font-mono tabular-nums mr-2">
                      {section.number}
                    </span>
                    {section.heading}
                  </h2>

                  {section.paragraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className="text-[15px] text-[#334155] leading-[1.68] max-w-[72ch]"
                    >
                      {para}
                    </p>
                  ))}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="space-y-2.5 pl-5 list-disc marker:text-[#059669] max-w-[72ch]">
                      {section.bullets.map((bullet, bIdx) => (
                        <li
                          key={bIdx}
                          className="text-[14.5px] text-[#334155] leading-[1.65] pl-1"
                        >
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.table && section.table.length > 0 && (
                    <div className="overflow-hidden rounded-[14px] border border-[#DCE7E9] bg-[#F7FBFA]/80 mt-3">
                      <dl className="divide-y divide-[#DCE7E9]">
                        {section.table.map((row) => (
                          <div
                            key={row.label}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 px-4 py-3.5 text-sm"
                          >
                            <dt className="sm:col-span-4 font-semibold text-[#0F172A]">
                              {row.label}
                            </dt>
                            <dd className="sm:col-span-8 text-[#334155] leading-relaxed">
                              {row.detail}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Statutory Contact & Escalation Box (Clean Hairline Border, No Left Stripe) */}
            <div className="mt-10 pt-8 border-t border-slate-200/80">
              <div className="rounded-[16px] bg-[#ECFDF5]/60 border border-[#D1FAE5] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                    <span>Compliance, Data Rights &amp; Grievance Contact</span>
                  </div>
                  <p className="text-xs sm:text-[13.5px] text-[#475569] leading-relaxed">
                    {COMPLIANCE_CONTACT.grievanceOfficer} · {COMPLIANCE_CONTACT.registeredAddress}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs">
                    <a
                      href={`mailto:${COMPLIANCE_CONTACT.grievanceEmail}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[#059669] hover:text-[#047857]"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{COMPLIANCE_CONTACT.grievanceEmail}</span>
                    </a>
                    <a
                      href={`mailto:${COMPLIANCE_CONTACT.accountsComplianceEmail}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[#334155] hover:text-[#047857]"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{COMPLIANCE_CONTACT.accountsComplianceEmail}</span>
                    </a>
                    <a
                      href={`tel:${COMPLIANCE_CONTACT.officePhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#334155] hover:text-[#047857]"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{COMPLIANCE_CONTACT.officePhone}</span>
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 print:hidden">
                  <Button variant="secondary" size="sm" onClick={onBackLanding}>
                    Return to Landing
                  </Button>
                  <Button variant="primary" size="sm" onClick={onGoLogin}>
                    Portal Sign In
                  </Button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
