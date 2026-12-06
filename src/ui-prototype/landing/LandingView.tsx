import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Building2, Mail, MapPin, Phone } from 'lucide-react';
import { BRAND } from '../../config/brand';
import {
  COMPLIANCE_CONTACT,
  COMPLIANCE_DOCUMENTS,
  CompliancePageSlug,
} from '../../config/compliancePages';
import { useJasujaStore } from '../../state/JasujaStore';
import { Button } from '../primitives/Button';
import { IsometricSkylineFallback } from '../primitives/Illustrations';
import { JasujaLogo } from '../primitives/JasujaLogo';

const LazyLanding3DScene = lazy(() =>
  import('../three/Landing3DScene').then((m) => ({ default: m.Landing3DScene }))
);

export interface LandingViewProps {
  onGoLogin: () => void;
  onQuickEnterBuilder: () => void;
  onOpenLegalPage: (slug: CompliancePageSlug) => void;
}

const SCROLL_STAGES = [
  { index: 0, label: '01. Tower Rise', targetProgress: 0.16 },
  { index: 1, label: '02. Floor Opening', targetProgress: 0.50 },
  { index: 2, label: '03. Full Campus', targetProgress: 0.94 },
] as const;

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function LandingView({
  onGoLogin,
  onQuickEnterBuilder,
  onOpenLegalPage,
}: LandingViewProps) {
  const { properties, propertyManagers, getAssignedPropertyIdsForManager } = useJasujaStore();
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number>(0);
  const wakeRenderRef = useRef<(() => void) | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<number>(0);

  const [activeStage, setActiveStage] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) {
      setReducedMotion(true);
      return;
    }

    // Pure native passive scroll listener — ZERO Lenis wheel hijacking, ZERO GSAP overhead!
    const syncScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(rect.height - window.innerHeight, 1);
      const raw = -rect.top / scrollable;
      const p = raw < 0 ? 0 : raw > 1 ? 1 : raw;

      progressRef.current = p;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p})`;
      }

      const nextStage = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
      if (nextStage !== stageRef.current) {
        stageRef.current = nextStage;
        setActiveStage(nextStage);
      }

      wakeRenderRef.current?.();
    };

    syncScroll();
    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
    };
  }, []);

  const scrollToSection = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    },
    [reducedMotion]
  );

  const scrollToStage = useCallback(
    (targetProgress: number) => {
      const runway = runwayRef.current;
      if (!runway) return;
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(runway.offsetHeight - window.innerHeight, 1);
      window.scrollTo({
        top: runwayTop + scrollable * targetProgress,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion]
  );

  return (
    <div className="min-h-screen workspace-ambient-bg text-[#0F172A] flex flex-col">
      {/* Minimal Floating Frosted Glass Top Menu Bar */}
      <div className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 pt-3 pointer-events-none">
        <header className="pointer-events-auto max-w-7xl mx-auto h-15 rounded-[16px] bg-white/78 backdrop-blur-xl border border-white/85 ring-1 ring-slate-900/[0.06] shadow-[0_6px_24px_-10px_rgba(30,41,59,0.10)] px-4 sm:px-6 flex items-center justify-between gap-6">
          <a
            href="#landing-showcase"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('landing-showcase');
            }}
            className="whitespace-nowrap shrink-0"
          >
            <JasujaLogo animateOnMount size="md" />
          </a>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button variant="primary" size="sm" onClick={onGoLogin}>
              Sign In
            </Button>
          </div>
        </header>
      </div>

      {/* Crisp 3-Stage Sticky 3D Scroll-Opening Runway (Zero Lenis/GSAP Lag) */}
      <section
        id="landing-showcase"
        ref={runwayRef}
        className={`relative w-full ${reducedMotion ? 'pt-24 pb-8' : 'h-[245vh] sm:h-[290vh]'}`}
      >
        {reducedMotion ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="max-w-xl rounded-[20px] bg-white/85 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.06] p-6 sm:p-7 shadow-lg">
              <p className="text-[13px] font-medium text-[#047857]">
                {BRAND.name} · {BRAND.city}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A] mt-1.5">
                Property &amp; Asset Portal
              </h1>
              <p className="text-sm text-[#475569] mt-2 leading-relaxed">
                Explore {BRAND.name}&apos;s Pune residential and commercial portfolio or sign in to
                manage properties, agreements, and services.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 mt-5">
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={onGoLogin}
                >
                  Open Role Sign-In
                </Button>
                <Button variant="secondary" size="md" onClick={onQuickEnterBuilder}>
                  Builder Workspace
                </Button>
              </div>
            </div>
            <div className="rounded-[24px] bg-white/80 border border-[#E4E9F2] p-6">
              <IsometricSkylineFallback className="max-w-3xl mx-auto" />
            </div>
          </div>
        ) : (
          <>
            {/* Sticky Full-Viewport 3D Canvas — scrolls smoothly out of view after Stage 3 */}
            <div className="sticky top-0 h-screen w-full overflow-hidden">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center bg-[#F3F6FB] p-8">
                    <IsometricSkylineFallback className="max-w-2xl" />
                  </div>
                }
              >
                <LazyLanding3DScene progressRef={progressRef} wakeRenderRef={wakeRenderRef} />
              </Suspense>

              {/* Whisper-Quiet Bottom Scroll Stage Bar + Skip to Managers */}
              <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 px-4 sm:px-6">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                  <div className="pointer-events-auto rounded-[14px] bg-white/80 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.06] shadow-[0_8px_24px_-8px_rgba(15,23,42,0.12)] px-3 py-2 flex flex-col gap-1.5">
                    <div className="flex items-center gap-3 text-[11.5px] font-medium">
                      {SCROLL_STAGES.map((st) => {
                        const isCurrent = activeStage === st.index;
                        return (
                          <button
                            key={st.index}
                            type="button"
                            onClick={() => scrollToStage(st.targetProgress)}
                            className={`transition-colors cursor-pointer whitespace-nowrap ${
                              isCurrent
                                ? 'text-[#059669] font-semibold'
                                : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="h-[2.5px] w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        ref={progressBarRef}
                        className="h-full w-full origin-left bg-[#059669] will-change-transform"
                        style={{ transform: 'scaleX(0)' }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => scrollToSection('landing-managers')}
                    className="pointer-events-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[12px] bg-white/84 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.06] shadow-[0_6px_18px_-6px_rgba(15,23,42,0.12)] text-xs font-medium text-[#334155] hover:text-[#047857] transition-colors cursor-pointer"
                  >
                    <span>Skip to Managers</span>
                    <ArrowDown className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Hero Card Placed Cleanly at Top Only — Glides Away Naturally Leaving Unobstructed 3D Scroll */}
            <div className="pointer-events-none absolute top-0 inset-x-0 z-10 h-screen flex items-center">
              <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-12">
                <div className="pointer-events-auto max-w-md rounded-[22px] bg-white/82 backdrop-blur-xl border border-white/88 ring-1 ring-slate-900/[0.06] shadow-[0_14px_38px_-14px_rgba(15,23,42,0.16)] p-6 sm:p-7">
                  <p className="text-[13px] font-medium text-[#047857]">
                    {BRAND.name} · {BRAND.city}
                  </p>
                  <h1 className="font-display text-3xl sm:text-[38px] font-semibold tracking-tight text-[#0F172A] mt-1.5 leading-[1.12]">
                    Property &amp; Asset Portal
                  </h1>
                  <p className="text-sm text-[#475569] mt-2.5 leading-relaxed">
                    Scroll down to watch the {BRAND.name} flagship tower rise and open in 3D, or
                    sign in directly to your workspace.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 mt-5">
                    <Button
                      variant="primary"
                      size="md"
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                      onClick={onGoLogin}
                    >
                      Open Role Sign-In
                    </Button>
                    <Button variant="secondary" size="md" onClick={onQuickEnterBuilder}>
                      Builder Workspace
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Property Managers Directory (Only Content Section Below the 3D Scroll Stage) */}
      <section
        id="landing-managers"
        className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-14 pb-16 scroll-mt-20 flex-1"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-[13px] font-medium text-[#047857]">Property Operations Desk</p>
            <h2 className="font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#0F172A] mt-0.5">
              Property Managers
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              Reach out directly to the assigned {BRAND.name} property manager for site inquiries,
              leasing, or occupant support.
            </p>
          </div>
          <p className="text-xs font-mono text-[#64748B] tabular-nums">
            {propertyManagers.length} active managers · {properties.length} properties
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {propertyManagers.map((mgr) => {
            const assignedIds = getAssignedPropertyIdsForManager(mgr.id);
            const assignedProps = properties.filter((p) => assignedIds.includes(p.id));

            return (
              <article
                key={mgr.id}
                className="rounded-[18px] bg-white/88 backdrop-blur-md border border-[#DCE7E9] shadow-[0_2px_6px_rgba(15,23,42,0.03),0_10px_28px_-14px_rgba(15,23,42,0.10)] p-6 flex flex-col justify-between gap-5 transition-all hover:border-[#A7F3D0] hover:shadow-[0_12px_30px_-14px_rgba(5,150,105,0.16)]"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-[12px] bg-[#059669] text-white font-display text-sm font-semibold flex items-center justify-center shrink-0 shadow-[0_4px_12px_-4px_rgba(5,150,105,0.45)]">
                      {initialsOf(mgr.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-[#0F172A] truncate">
                        {mgr.name}
                      </h3>
                      <p className="text-xs text-[#64748B]">Property Manager · {mgr.id}</p>
                    </div>
                  </div>

                  {/* Assigned Properties */}
                  <div className="pt-3 border-t border-slate-200/75 space-y-2">
                    <p className="text-xs font-medium text-[#64748B]">Assigned Properties</p>
                    {assignedProps.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">No properties currently assigned</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {assignedProps.map((prop) => (
                          <li
                            key={prop.id}
                            className="flex items-start gap-2 text-xs text-[#1E293B]"
                          >
                            <Building2
                              className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span className="leading-snug">
                              <span className="font-medium text-[#0F172A]">{prop.name}</span>
                              <span className="text-[#64748B]"> · {prop.address}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Direct Contact Links */}
                <div className="pt-3.5 border-t border-slate-200/75 space-y-2 text-xs">
                  <a
                    href={`tel:${mgr.contactNumber.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 text-[#334155] hover:text-[#047857] transition-colors font-mono tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#059669] shrink-0" aria-hidden="true" />
                    <span>{mgr.contactNumber}</span>
                  </a>
                  <a
                    href={`mailto:${mgr.email}`}
                    className="flex items-center gap-2 text-[#334155] hover:text-[#047857] transition-colors truncate"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#059669] shrink-0" aria-hidden="true" />
                    <span className="truncate">{mgr.email}</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Structured Frosted-Glass Government Compliance Footer */}
      <footer className="relative z-10 px-4 sm:px-6 pb-6 pt-4">
        <div className="max-w-7xl mx-auto rounded-[22px] bg-white/78 backdrop-blur-xl border border-white/90 ring-1 ring-slate-900/[0.06] shadow-[0_10px_36px_-16px_rgba(30,41,59,0.12)] px-6 sm:px-9 pt-9 pb-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10">
            {/* Column 1: Brand & Registered Office */}
            <div className="md:col-span-5 space-y-3.5">
              <JasujaLogo size="md" />
              <p className="text-xs sm:text-[13.5px] text-[#475569] leading-relaxed max-w-sm">
                Residential, commercial, and land asset operations portal for {BRAND.name} in{' '}
                {BRAND.city}.
              </p>
              <div className="space-y-2 pt-1 text-xs text-[#475569]">
                <p className="flex items-start gap-2 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-[#059669] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{COMPLIANCE_CONTACT.registeredAddress}</span>
                </p>
                <div>
                  <a
                    href={`mailto:${COMPLIANCE_CONTACT.grievanceEmail}`}
                    className="inline-flex items-center gap-1.5 text-[#334155] hover:text-[#047857] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#059669] shrink-0" aria-hidden="true" />
                    <span>{COMPLIANCE_CONTACT.grievanceEmail}</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Column 2: Data Protection & Privacy (DPDP Act 2023) */}
            <div className="md:col-span-3 space-y-3">
              <h3 className="font-display text-xs font-semibold text-[#0F172A] tracking-tight">
                Data Protection &amp; Privacy
              </h3>
              <ul className="space-y-2 text-[13px]">
                {COMPLIANCE_DOCUMENTS.filter((d) => d.group === 'data-protection').map((item) => (
                  <li key={item.slug}>
                    <button
                      type="button"
                      onClick={() => onOpenLegalPage(item.slug)}
                      className="text-left text-[#475569] hover:text-[#047857] transition-colors cursor-pointer"
                    >
                      {item.navLabel}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Real Estate & Statutory Governance */}
            <div className="md:col-span-4 space-y-3">
              <h3 className="font-display text-xs font-semibold text-[#0F172A] tracking-tight">
                Statutory &amp; Real Estate Governance
              </h3>
              <ul className="space-y-2 text-[13px]">
                {COMPLIANCE_DOCUMENTS.filter((d) => d.group === 'real-estate-governance').map(
                  (item) => (
                    <li key={item.slug}>
                      <button
                        type="button"
                        onClick={() => onOpenLegalPage(item.slug)}
                        className="text-left text-[#475569] hover:text-[#047857] transition-colors cursor-pointer"
                      >
                        {item.navLabel}
                      </button>
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>

          {/* Centered Copyright Only */}
          <div className="mt-8 pt-5 border-t border-slate-200/80 text-center text-xs text-[#64748B]">
            <span className="font-medium text-[#334155]">
              © 2026 {BRAND.name}. All rights reserved.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
