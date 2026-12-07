import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  FileDown,
  FileSignature,
  Home,
  IndianRupee,
  Landmark,
  MessageSquare,
  ParkingSquare,
  Receipt,
  Shield,
  Sparkles,
  Store,
  UserPlus,
  Zap,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { resolvePropertyImageSrc } from '../../config/media';
import { formatINR, formatShortId } from '../../i18n';
import { ServiceModuleKey, WorkspaceScreen } from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import {
  buildMonthlyIncomeSeries,
  buildPropertyComparisonSeries,
  computeServiceHealth,
} from '../analytics/analyticsSelectors';
import {
  CHART_COLORS,
  DonutBreakdownChart,
  HorizontalProgressMeter,
  PropertyComparisonChart,
  RevenueTrendChart,
  formatCompactINR,
} from '../analytics/ExecutiveCharts';
import { PdfReportModal } from '../analytics/PdfReportModal';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { PropertyImage } from '../primitives/PropertyImage';

export interface ManagerDashboardProps {
  managerName: string;
  assignedPropertyIds: string[];
  selectedPropertyFilter: string;
  onChangePropertyFilter: (propertyId: string) => void;
  onOpenProperty: (propertyId: string) => void;
  onOpenService: (service: ServiceModuleKey, propertyId?: string) => void;
  onNavigate?: (screen: WorkspaceScreen) => void;
}

const SERVICE_SHORTCUTS: Array<{
  key: ServiceModuleKey;
  label: string;
  icon: React.ReactNode;
}> = [
  { key: 'rent-agreement', label: 'Rent Agreement', icon: <FileSignature className="w-4 h-4 text-[#047857]" /> },
  { key: 'income', label: 'Income', icon: <IndianRupee className="w-4 h-4 text-[#047857]" /> },
  { key: 'cleaning', label: 'Cleaning', icon: <Sparkles className="w-4 h-4 text-[#047857]" /> },
  { key: 'security', label: 'Security', icon: <Shield className="w-4 h-4 text-[#047857]" /> },
  { key: 'parking', label: 'Parking', icon: <ParkingSquare className="w-4 h-4 text-[#047857]" /> },
  { key: 'property-tax', label: 'Property Tax', icon: <Landmark className="w-4 h-4 text-[#047857]" /> },
  { key: 'visitor-parking', label: 'Visitor Parking', icon: <Car className="w-4 h-4 text-[#047857]" /> },
  { key: 'electricity', label: 'Electricity', icon: <Zap className="w-4 h-4 text-[#047857]" /> },
];

export function ManagerDashboard({
  managerName,
  assignedPropertyIds,
  selectedPropertyFilter,
  onChangePropertyFilter,
  onOpenProperty,
  onOpenService,
  onNavigate,
}: ManagerDashboardProps) {
  const {
    properties,
    floors,
    subProperties,
    parkingSlots,
    services,
    getPropertyCounts,
    updateServiceRequestStatus,
  } = useJasujaStore();

  const [timeframe, setTimeframe] = useState<6 | 12>(6);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const assignedSet = useMemo(() => new Set(assignedPropertyIds), [assignedPropertyIds]);

  const assignedProperties = useMemo(
    () => properties.filter((p) => assignedSet.has(p.id)),
    [properties, assignedSet]
  );

  const effectiveFilter =
    selectedPropertyFilter === 'all' || assignedSet.has(selectedPropertyFilter)
      ? selectedPropertyFilter
      : 'all';

  const activePropertyIds = useMemo(() => {
    if (effectiveFilter === 'all') return assignedPropertyIds;
    return [effectiveFilter];
  }, [effectiveFilter, assignedPropertyIds]);

  const activeSet = useMemo(() => new Set(activePropertyIds), [activePropertyIds]);

  const displayedProperties = useMemo(
    () =>
      effectiveFilter === 'all'
        ? assignedProperties
        : assignedProperties.filter((p) => p.id === effectiveFilter),
    [effectiveFilter, assignedProperties]
  );

  const scopedMetrics = useMemo(() => {
    const floorCount = floors.filter((f) => activeSet.has(f.propertyId)).length;
    const scopedUnits = subProperties.filter((u) => activeSet.has(u.propertyId));
    const flatCount = scopedUnits.filter((u) => u.type === 'flat').length;
    const shopCount = scopedUnits.filter((u) => u.type === 'shop').length;
    const occupiedUnits = scopedUnits.filter((u) => u.occupancyStatus === 'occupied').length;
    const occupancyPct =
      scopedUnits.length > 0 ? Math.round((occupiedUnits / scopedUnits.length) * 100) : 0;

    const scopedParking = parkingSlots.filter((s) => activeSet.has(s.propertyId));
    const allocatedParking = scopedParking.filter((s) => s.allocatedSubPropertyId !== null).length;
    const parkingPct =
      scopedParking.length > 0 ? Math.round((allocatedParking / scopedParking.length) * 100) : 0;

    const scopedIncome = services.incomeRecords.filter((r) => activeSet.has(r.propertyId));
    const rentalIncome = scopedIncome
      .filter((r) => r.category === 'rental')
      .reduce((sum, r) => sum + r.amount, 0);
    const saleIncome = scopedIncome
      .filter((r) => r.category === 'sale')
      .reduce((sum, r) => sum + r.amount, 0);

    const activeVisitors = services.visitorParkingRecords.filter(
      (v) => activeSet.has(v.propertyId) && v.status === 'Parked'
    ).length;

    return {
      propertiesCount: activePropertyIds.length,
      floorCount,
      flatCount,
      shopCount,
      occupiedUnits,
      totalUnits: scopedUnits.length,
      occupancyPct,
      allocatedParking,
      totalParkingSlots: scopedParking.length,
      parkingPct,
      rentalIncome,
      saleIncome,
      activeVisitors,
    };
  }, [
    activePropertyIds,
    activeSet,
    floors,
    subProperties,
    parkingSlots,
    services.incomeRecords,
    services.visitorParkingRecords,
  ]);

  const scopedMonthlySeries = useMemo(() => {
    const filtered = services.incomeRecords.filter((r) => activeSet.has(r.propertyId));
    return buildMonthlyIncomeSeries(filtered, timeframe);
  }, [services.incomeRecords, activeSet, timeframe]);

  const scopedPropertyComparison = useMemo(
    () => buildPropertyComparisonSeries(displayedProperties, subProperties, parkingSlots, services),
    [displayedProperties, subProperties, parkingSlots, services]
  );

  const scopedHealth = useMemo(
    () => computeServiceHealth(services, activeSet),
    [services, activeSet]
  );

  const scopedRequests = useMemo(
    () => services.serviceRequests.filter((r) => activeSet.has(r.propertyId)),
    [services.serviceRequests, activeSet]
  );

  const scopedPendingProofs = useMemo(
    () =>
      services.paymentProofs.filter(
        (p) => activeSet.has(p.propertyId) && p.status === 'Pending Verification'
      ),
    [services.paymentProofs, activeSet]
  );

  const scopedOpenTickets = useMemo(
    () =>
      services.supportTickets.filter(
        (t) => activeSet.has(t.propertyId) && t.status === 'Open'
      ),
    [services.supportTickets, activeSet]
  );

  const scopeTitle =
    effectiveFilter === 'all'
      ? `All Assigned Properties (${assignedProperties.length})`
      : displayedProperties[0]?.name ?? 'Assigned Property';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#047857]">{BRAND.name}</span>
            <span aria-hidden="true">·</span>
            <span>Property Manager — Admin</span>
            <span aria-hidden="true">·</span>
            <span>{managerName}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
            Assigned Operations Analytics
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Live cashflow, occupancy, parking utilization, and operational compliance scoped
            strictly to your assigned properties.
          </p>
        </div>

        {assignedProperties.length > 0 && (
          <div className="shrink-0">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<FileDown className="w-4 h-4" />}
              onClick={() => setPdfModalOpen(true)}
            >
              Export PDF Report
            </Button>
          </div>
        )}
      </div>

      {/* Scope Filter & Quick Actions Bar */}
      {assignedProperties.length > 0 && (
        <div className="rounded-[14px] bg-white/85 border border-[#E2E8F0] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <label
              htmlFor="manager-property-selector"
              className="text-xs font-medium text-[#64748B] whitespace-nowrap"
            >
              Active Property Scope
            </label>
            <select
              id="manager-property-selector"
              value={effectiveFilter}
              onChange={(e) => onChangePropertyFilter(e.target.value)}
              className="min-h-[40px] w-full sm:w-auto sm:min-w-[240px] rounded-[10px] bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
            >
              {assignedProperties.length > 1 && (
                <option value="all">
                  All Assigned Properties ({assignedProperties.length})
                </option>
              )}
              {assignedProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatShortId('PROP', p.id)})
                </option>
              ))}
            </select>
          </div>

          {onNavigate && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<UserPlus className="w-4 h-4 text-[#059669]" />}
                onClick={() => onNavigate('tenants-shopkeepers')}
              >
                Add Tenant / Shopkeeper
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Receipt className="w-4 h-4 text-[#B45309]" />}
                onClick={() => onNavigate('payment-verifications')}
              >
                Verify Payments ({scopedPendingProofs.length})
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<MessageSquare className="w-4 h-4 text-[#059669]" />}
                onClick={() => onNavigate('support-tickets')}
              >
                Tickets ({scopedOpenTickets.length})
              </Button>
            </div>
          )}
        </div>
      )}

      {assignedProperties.length === 0 ? (
        <Card padding="lg" className="text-center space-y-3">
          <Building2 className="w-9 h-9 text-[#94A3B8] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            No properties currently assigned
          </h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            Your Property Manager account has no active property assignments. Switch to Builder —
            Super Admin and assign one or more properties from Property Managers to see live charts
            and operations here.
          </p>
        </Card>
      ) : (
        <>
          {/* Scoped KPI Bento Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card padding="md" onClick={() => onOpenService('income', effectiveFilter)}>
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Scoped Rental Income</span>
                <IndianRupee className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#047857] mt-2">
                {formatINR(scopedMetrics.rentalIncome)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">12M recurring lease collections</p>
            </Card>

            <Card padding="md" onClick={() => onOpenService('income', effectiveFilter)}>
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Scoped Sale Income</span>
                <IndianRupee className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
              </div>
              <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#0F172A] mt-2">
                {formatCompactINR(scopedMetrics.saleIncome)}
              </p>
              <p className="text-xs text-[#64748B] mt-1">Separated unit sale tranches</p>
            </Card>

            <Card padding="md">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Unit Occupancy</span>
                <Home className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#0F172A] mt-2">
                {scopedMetrics.occupancyPct}%
              </p>
              <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                {scopedMetrics.occupiedUnits}/{scopedMetrics.totalUnits} occupied ·{' '}
                {scopedMetrics.flatCount}F / {scopedMetrics.shopCount}S
              </p>
            </Card>

            <Card padding="md" onClick={() => onOpenService('parking', effectiveFilter)}>
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Parking &amp; Service Health</span>
                <ParkingSquare className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              </div>
              <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#0F172A] mt-2">
                {scopedHealth.overallScorePct}%
              </p>
              <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                {scopedMetrics.allocatedParking}/{scopedMetrics.totalParkingSlots} bays ·{' '}
                {scopedMetrics.activeVisitors} visitors parked
              </p>
            </Card>
          </div>

          {/* Pending Payment Proof Verifications Alert Strip (Scoped to Manager's Assigned Properties) */}
          {scopedPendingProofs.length > 0 && onNavigate && (
            <Card padding="sm" className="border-[#FDE68A] bg-[#FFFBEB]/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="p-2 rounded-[10px] bg-white border border-[#FDE68A] text-[#B45309] shrink-0">
                    <Receipt className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {scopedPendingProofs.length} Payment Proof
                      {scopedPendingProofs.length === 1 ? '' : 's'} Awaiting Your Verification
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Latest:{' '}
                      <span className="font-medium text-[#0F172A]">
                        {scopedPendingProofs[0].submittedByName}
                      </span>{' '}
                      · {scopedPendingProofs[0].billLabel} (
                      <span className="font-mono-num font-semibold">
                        {formatINR(scopedPendingProofs[0].amount)}
                      </span>
                      , UTR{' '}
                      <span className="font-mono text-[#047857]">
                        {scopedPendingProofs[0].transactionId}
                      </span>
                      )
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => onNavigate('payment-verifications')}
                >
                  Inspect &amp; Verify Queue
                </Button>
              </div>
            </Card>
          )}

          {/* Analytics Row (7 + 5): Scoped Revenue Trend + Utilization / Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <Card padding="md" className="lg:col-span-7 flex flex-col justify-between space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    Assigned Revenue Trend
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Separated Rental Income and Sale Income for {scopeTitle}.
                  </p>
                </div>

                <div className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F1F5F3] border border-[#E2E8F0] self-start">
                  {([6, 12] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTimeframe(m)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-[8px] cursor-pointer ${
                        timeframe === m
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {m}M
                    </button>
                  ))}
                </div>
              </div>

              <RevenueTrendChart data={scopedMonthlySeries} mode="both" height={250} />
            </Card>

            <Card padding="md" className="lg:col-span-5 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  {displayedProperties.length > 1
                    ? 'Assigned Property Comparison'
                    : 'Occupancy & Bay Distribution'}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {displayedProperties.length > 1
                    ? 'Compare occupancy and parking utilization across your assigned assets.'
                    : `Live unit occupancy and allocated bays in ${displayedProperties[0]?.name}.`}
                </p>
              </div>

              {displayedProperties.length > 1 ? (
                <PropertyComparisonChart
                  data={scopedPropertyComparison}
                  metric="utilization"
                  height={230}
                  onSelectProperty={onOpenProperty}
                />
              ) : (
                <div className="py-3">
                  <DonutBreakdownChart
                    slices={[
                      {
                        label: 'Occupied Units',
                        value: scopedMetrics.occupiedUnits,
                        color: CHART_COLORS.emerald,
                      },
                      {
                        label: 'Vacant Units',
                        value: Math.max(0, scopedMetrics.totalUnits - scopedMetrics.occupiedUnits),
                        color: CHART_COLORS.amber,
                      },
                      {
                        label: 'Allocated Parking',
                        value: scopedMetrics.allocatedParking,
                        color: CHART_COLORS.teal,
                      },
                    ]}
                    centerValue={`${scopedMetrics.occupancyPct}%`}
                    centerLabel="Occupied"
                  />
                </div>
              )}

              <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-2 gap-3 text-xs">
                <HorizontalProgressMeter
                  label="Tax Compliance"
                  statusText={`${scopedHealth.taxPaidPct}%`}
                  percent={scopedHealth.taxPaidPct}
                  tone={scopedHealth.taxPendingAmount > 0 ? 'amber' : 'emerald'}
                />
                <HorizontalProgressMeter
                  label="Electricity Paid"
                  statusText={`${scopedHealth.elecPaidPct}%`}
                  percent={scopedHealth.elecPaidPct}
                  tone={scopedHealth.elecDueAmount > 0 ? 'amber' : 'emerald'}
                />
              </div>
            </Card>
          </div>

          {/* Operational Row (7 + 5): Tenant Service Requests + Assigned Properties */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <Card padding="none" className="lg:col-span-7 overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    Tenant Service Requests ({scopedRequests.length})
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Requests logged by residents and commercial lessees in your assigned properties.
                  </p>
                </div>
                <Store className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              </div>

              {scopedRequests.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B]">
                  No active tenant requests in the selected property scope.
                </div>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {scopedRequests.map((req) => {
                    const prop = properties.find((p) => p.id === req.propertyId);
                    return (
                      <div
                        key={req.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span className="font-mono-num font-medium text-[#047857]">
                              {req.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{req.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{prop?.name ?? req.propertyId}</span>
                            {req.priority === 'Urgent' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#B91C1C]">Urgent</span>
                              </>
                            )}
                          </div>
                          <p className="text-sm font-medium text-[#0F172A]">{req.summary}</p>
                          <p className="text-xs text-[#64748B]">
                            {req.requestedBy} · Logged {req.createdAt}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-xs font-semibold ${
                              req.status === 'Resolved'
                                ? 'text-[#047857]'
                                : req.status === 'In Progress'
                                  ? 'text-[#B45309]'
                                  : 'text-[#0F172A]'
                            }`}
                          >
                            {req.status}
                          </span>
                          {req.status !== 'Resolved' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              onClick={() => updateServiceRequestStatus(req.id, 'Resolved')}
                            >
                              Mark Resolved
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card padding="md" className="lg:col-span-5 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">
                  Operational Service Readiness
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Direct shortcuts to update logs across your assigned properties.
                </p>
              </div>
              <div className="space-y-3.5">
                <HorizontalProgressMeter
                  label="Cleaning Completion"
                  statusText={`${scopedHealth.cleaningCompletedCount}/${scopedHealth.cleaningTotalCount} Completed`}
                  percent={scopedHealth.cleaningPct}
                  tone={scopedHealth.cleaningPct >= 50 ? 'emerald' : 'amber'}
                />
                <HorizontalProgressMeter
                  label="Security Guard Posts"
                  statusText={`${scopedHealth.securityActivePosts}/${scopedHealth.securityTotalPosts} Active (${scopedHealth.securityGuardsTotal} Guards)`}
                  percent={scopedHealth.securityPct}
                  tone="emerald"
                />
                <HorizontalProgressMeter
                  label="Permanent Parking Utilization"
                  statusText={`${scopedMetrics.allocatedParking}/${scopedMetrics.totalParkingSlots} Bays (${scopedMetrics.parkingPct}%)`}
                  percent={scopedMetrics.parkingPct}
                  tone="slate"
                />
              </div>

              <div className="pt-2 border-t border-[#F1F5F9] grid grid-cols-2 gap-2">
                {SERVICE_SHORTCUTS.map((svc) => (
                  <button
                    key={svc.key}
                    type="button"
                    onClick={() => onOpenService(svc.key, effectiveFilter)}
                    className="flex items-center justify-between gap-2 rounded-[10px] border border-[#E2E8F0] px-3 py-2 text-xs font-medium text-[#0F172A] hover:border-[#047857] hover:bg-[#ECFDF5]/40 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      {svc.icon}
                      <span className="truncate">{svc.label}</span>
                    </span>
                    <ArrowRight className="w-3 h-3 text-[#94A3B8] shrink-0" />
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Assigned Properties Cards */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Assigned Properties ({displayedProperties.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {displayedProperties.map((prop) => {
                const counts = getPropertyCounts(prop.id);
                const imageSrc = resolvePropertyImageSrc(prop.imageKey);
                return (
                  <Card key={prop.id} padding="none" className="overflow-hidden flex flex-col">
                    <PropertyImage
                      src={imageSrc}
                      alt={prop.name}
                      aspectClass="aspect-[16/9]"
                      className="rounded-none border-0"
                    />
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[#64748B]">
                          <span className="font-mono-num font-medium text-[#047857]">
                            {formatShortId('PROP', prop.id)}
                          </span>
                          <span className="capitalize">{prop.type}</span>
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#0F172A]">
                          {prop.name}
                        </h3>
                        <p className="text-xs text-[#64748B] line-clamp-1">{prop.address}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] text-xs text-[#475569] tabular-nums">
                          <span>{counts.floors} Floors</span>
                          <span aria-hidden="true">·</span>
                          <span>{counts.flats} Flats</span>
                          <span aria-hidden="true">·</span>
                          <span>{counts.shops} Shops</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {counts.allocatedParking}/{counts.totalParkingSlots} Parking
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        onClick={() => onOpenProperty(prop.id)}
                      >
                        Inspect Floors &amp; 3D View
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* Manager Scoped PDF Report Modal */}
          <PdfReportModal
            open={pdfModalOpen}
            onClose={() => setPdfModalOpen(false)}
            reportTitle={`${BRAND.name} — Property Manager Operational Report`}
            reportSubtitle={`Scoped ${timeframe}-Month Cashflow, Occupancy & Facility Operations Summary`}
            preparedFor={managerName}
            roleTitle="Property Manager — Admin"
            scopeLabel={scopeTitle}
            kpis={[
              {
                label: 'Rental Income (12M)',
                value: formatINR(scopedMetrics.rentalIncome),
                sublabel: 'Assigned properties',
              },
              {
                label: 'Sale Income',
                value: formatCompactINR(scopedMetrics.saleIncome),
                sublabel: 'Separated tranches',
              },
              {
                label: 'Unit Occupancy',
                value: `${scopedMetrics.occupancyPct}%`,
                sublabel: `${scopedMetrics.occupiedUnits}/${scopedMetrics.totalUnits} occupied`,
              },
              {
                label: 'Service Health',
                value: `${scopedHealth.overallScorePct}%`,
                sublabel: `${scopedMetrics.allocatedParking}/${scopedMetrics.totalParkingSlots} parking bays`,
              },
            ]}
            sections={[
              {
                id: 'mgr-revenue',
                label: `Scoped Monthly Rental vs. Sale Trend (${timeframe} Months)`,
                content: <RevenueTrendChart data={scopedMonthlySeries} mode="both" height={225} />,
              },
              {
                id: 'mgr-utilization',
                label: 'Assigned Property Occupancy & Parking Utilization',
                content: (
                  <PropertyComparisonChart
                    data={scopedPropertyComparison}
                    metric="utilization"
                    height={210}
                  />
                ),
              },
            ]}
            tables={[
              {
                title: 'Assigned Properties Snapshot',
                columns: ['Property', 'Type', 'Floors', 'Flats / Shops', 'Parking Bays'],
                rows: displayedProperties.map((p) => {
                  const counts = getPropertyCounts(p.id);
                  return [
                    `${p.name} (${p.id})`,
                    p.type,
                    counts.floors,
                    `${counts.flats}F / ${counts.shops}S`,
                    `${counts.allocatedParking}/${counts.totalParkingSlots}`,
                  ];
                }),
              },
            ]}
          />
        </>
      )}
    </div>
  );
}
