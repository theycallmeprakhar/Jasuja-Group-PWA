import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Car,
  FileDown,
  FileSignature,
  Home,
  IndianRupee,
  Landmark,
  MessageSquare,
  ParkingSquare,
  Plus,
  Receipt,
  Shield,
  Sparkles,
  Store,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatINR } from '../../i18n';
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

export interface BuilderDashboardProps {
  onNavigate: (screen: WorkspaceScreen) => void;
  onOpenProperty: (propertyId: string) => void;
  onOpenService: (service: ServiceModuleKey, propertyId?: string) => void;
}

const SERVICE_DIRECTORY: Array<{
  key: ServiceModuleKey;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  { key: 'rent-agreement', label: 'Rent Agreement', desc: 'Flat & shop leases', icon: <FileSignature className="w-4 h-4 text-[#047857]" /> },
  { key: 'income', label: 'Income', desc: 'Rental & sale ledger', icon: <IndianRupee className="w-4 h-4 text-[#047857]" /> },
  { key: 'cleaning', label: 'Cleaning', desc: 'Housekeeping logs', icon: <Sparkles className="w-4 h-4 text-[#047857]" /> },
  { key: 'security', label: 'Security', desc: 'Guard posts & shifts', icon: <Shield className="w-4 h-4 text-[#047857]" /> },
  { key: 'parking', label: 'Parking', desc: 'Allocated bays', icon: <ParkingSquare className="w-4 h-4 text-[#047857]" /> },
  { key: 'property-tax', label: 'Property Tax', desc: 'Municipal tax records', icon: <Landmark className="w-4 h-4 text-[#047857]" /> },
  { key: 'visitor-parking', label: 'Visitor Parking', desc: 'Short-term visitor bays', icon: <Car className="w-4 h-4 text-[#047857]" /> },
  { key: 'electricity', label: 'Electricity', desc: 'Property & unit meters', icon: <Zap className="w-4 h-4 text-[#047857]" /> },
];

export function BuilderDashboard({
  onNavigate,
  onOpenProperty,
  onOpenService,
}: BuilderDashboardProps) {
  const {
    properties,
    landAssets,
    floors,
    subProperties,
    parkingSlots,
    propertyManagers,
    occupants,
    services,
    getAssignedManagerForProperty,
    getPropertyCounts,
  } = useJasujaStore();

  const pendingProofs = useMemo(
    () => services.paymentProofs.filter((p) => p.status === 'Pending Verification'),
    [services.paymentProofs]
  );

  const [timeframe, setTimeframe] = useState<6 | 12>(12);
  const [incomeMode, setIncomeMode] = useState<'both' | 'rental' | 'sale'>('both');
  const [comparisonMetric, setComparisonMetric] = useState<'utilization' | 'yield'>('utilization');
  const [allocationTab, setAllocationTab] = useState<'units' | 'land'>('units');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const metrics = useMemo(() => {
    const totalFlats = subProperties.filter((u) => u.type === 'flat').length;
    const totalShops = subProperties.filter((u) => u.type === 'shop').length;
    const occupiedUnits = subProperties.filter((u) => u.occupancyStatus === 'occupied').length;
    const occupancyPct =
      subProperties.length > 0 ? Math.round((occupiedUnits / subProperties.length) * 100) : 0;

    const rentalIncome = services.incomeRecords
      .filter((r) => r.category === 'rental')
      .reduce((sum, r) => sum + r.amount, 0);
    const saleIncome = services.incomeRecords
      .filter((r) => r.category === 'sale')
      .reduce((sum, r) => sum + r.amount, 0);
    const saleRealized = services.incomeRecords
      .filter((r) => r.category === 'sale' && r.status === 'Received')
      .reduce((sum, r) => sum + r.amount, 0);
    const activeMonthlyRentRoll = services.rentAgreements
      .filter((a) => a.status !== 'Draft')
      .reduce((sum, a) => sum + a.monthlyRent, 0);

    const totalBuiltUpSqFt = properties.reduce((sum, p) => sum + p.totalSizeSqFt, 0);
    const linkedLandSqFt = landAssets
      .filter((l) => l.linkedPropertyId !== null)
      .reduce((sum, l) => sum + l.totalAreaSqFt, 0);
    const reserveLandSqFt = landAssets
      .filter((l) => l.linkedPropertyId === null)
      .reduce((sum, l) => sum + l.totalAreaSqFt, 0);

    const allocatedParking = parkingSlots.filter((s) => s.allocatedSubPropertyId !== null).length;
    const parkingPct =
      parkingSlots.length > 0 ? Math.round((allocatedParking / parkingSlots.length) * 100) : 0;

    return {
      totalProperties: properties.length,
      totalLandAssets: landAssets.length,
      independentLandCount: landAssets.filter((l) => l.linkedPropertyId === null).length,
      linkedLandCount: landAssets.filter((l) => l.linkedPropertyId !== null).length,
      totalFloors: floors.length,
      totalFlats,
      totalShops,
      occupiedUnits,
      totalUnits: subProperties.length,
      occupancyPct,
      totalManagers: propertyManagers.length,
      rentalIncome,
      saleIncome,
      saleRealized,
      activeMonthlyRentRoll,
      totalBuiltUpSqFt,
      linkedLandSqFt,
      reserveLandSqFt,
      allocatedParking,
      totalParkingSlots: parkingSlots.length,
      parkingPct,
    };
  }, [
    properties,
    landAssets,
    floors,
    subProperties,
    parkingSlots,
    propertyManagers,
    services.incomeRecords,
    services.rentAgreements,
  ]);

  const monthlySeries = useMemo(
    () => buildMonthlyIncomeSeries(services.incomeRecords, timeframe),
    [services.incomeRecords, timeframe]
  );

  const propertyComparison = useMemo(
    () => buildPropertyComparisonSeries(properties, subProperties, parkingSlots, services),
    [properties, subProperties, parkingSlots, services]
  );

  const serviceHealth = useMemo(() => computeServiceHealth(services), [services]);

  const attentionItems = useMemo(() => {
    const items: Array<{
      id: string;
      category: string;
      title: string;
      detail: string;
      severity: 'amber' | 'crimson';
      service: ServiceModuleKey;
      propertyId: string;
    }> = [];

    services.rentAgreements
      .filter((a) => a.status === 'Expiring Soon')
      .forEach((a) => {
        const prop = properties.find((p) => p.id === a.propertyId);
        items.push({
          id: `exp-${a.id}`,
          category: 'Lease Renewal',
          title: `${a.occupantName} · ${prop?.name ?? a.propertyId}`,
          detail: `Expires ${a.endDate} · ${formatINR(a.monthlyRent)}/mo`,
          severity: 'amber',
          service: 'rent-agreement',
          propertyId: a.propertyId,
        });
      });

    services.propertyTaxRecords
      .filter((t) => t.status === 'Pending')
      .forEach((t) => {
        const prop = properties.find((p) => p.id === t.propertyId);
        items.push({
          id: `tax-${t.id}`,
          category: 'Property Tax Pending',
          title: `${prop?.name ?? t.propertyId} (${t.assessmentYear})`,
          detail: `${formatINR(t.assessedAmount)} due ${t.dueDate}`,
          severity: 'crimson',
          service: 'property-tax',
          propertyId: t.propertyId,
        });
      });

    services.electricityRecords
      .filter((e) => e.status === 'Due')
      .forEach((e) => {
        const prop = properties.find((p) => p.id === e.propertyId);
        items.push({
          id: `elc-${e.id}`,
          category: 'Electricity Bill Due',
          title: `${prop?.name ?? e.propertyId} · ${e.meterNumber}`,
          detail: `${formatINR(e.amount)} · ${e.unitsConsumedKwh.toLocaleString('en-IN')} kWh (${e.billingMonth})`,
          severity: 'amber',
          service: 'electricity',
          propertyId: e.propertyId,
        });
      });

    services.serviceRequests
      .filter((r) => r.status !== 'Resolved')
      .slice(0, 2)
      .forEach((r) => {
        const prop = properties.find((p) => p.id === r.propertyId);
        items.push({
          id: `req-${r.id}`,
          category: `Tenant ${r.category}`,
          title: `${r.requestedBy} · ${prop?.name ?? r.propertyId}`,
          detail: r.summary,
          severity: r.priority === 'Urgent' ? 'crimson' : 'amber',
          service:
            r.category === 'Electricity'
              ? 'electricity'
              : r.category === 'Parking'
                ? 'parking'
                : r.category === 'Security'
                  ? 'security'
                  : 'cleaning',
          propertyId: r.propertyId,
        });
      });

    return items;
  }, [services, properties]);

  const donutSlices =
    allocationTab === 'units'
      ? [
          {
            label: 'Occupied Flats',
            value: subProperties.filter((u) => u.type === 'flat' && u.occupancyStatus === 'occupied').length,
            color: CHART_COLORS.emerald,
          },
          {
            label: 'Occupied Shops',
            value: subProperties.filter((u) => u.type === 'shop' && u.occupancyStatus === 'occupied').length,
            color: CHART_COLORS.teal,
          },
          {
            label: 'Vacant Units',
            value: subProperties.filter((u) => u.occupancyStatus === 'vacant').length,
            color: CHART_COLORS.amber,
          },
        ]
      : [
          {
            label: 'Developed (Linked)',
            value: metrics.linkedLandSqFt,
            color: CHART_COLORS.emerald,
            displayValue: `${metrics.linkedLandSqFt.toLocaleString('en-IN')} sq. ft.`,
          },
          {
            label: 'Undeveloped Reserve',
            value: metrics.reserveLandSqFt,
            color: CHART_COLORS.slate,
            displayValue: `${metrics.reserveLandSqFt.toLocaleString('en-IN')} sq. ft.`,
          },
        ];

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#047857]">{BRAND.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#0F172A]">Vijay Jasuja</span>
            <span aria-hidden="true">·</span>
            <span>Builder — Super Admin (Owner)</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
            Owner Command &amp; Portfolio Intelligence
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Live financial cashflow, cross-property yield and occupancy benchmarks, occupant
            payment verifications, and service compliance across all {metrics.totalProperties}{' '}
            registered {BRAND.name} properties.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {pendingProofs.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Receipt className="w-4 h-4 text-[#B45309]" />}
              onClick={() => onNavigate('payment-verifications')}
            >
              Verify Payments ({pendingProofs.length})
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<MessageSquare className="w-4 h-4 text-[#059669]" />}
            onClick={() => onNavigate('support-tickets')}
          >
            Support Tickets ({services.supportTickets.filter((t) => t.status === 'Open').length})
          </Button>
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
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => onNavigate('properties')}
          >
            Register Property
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<FileDown className="w-4 h-4" />}
            onClick={() => setPdfModalOpen(true)}
          >
            Export PDF Report
          </Button>
        </div>
      </div>

      {/* Primary Executive KPI Bento Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card padding="md" onClick={() => onOpenService('income', 'all')}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Rental Income (12M Ledger)</span>
            <TrendingUp className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#047857] mt-2">
            {formatINR(metrics.rentalIncome)}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] mt-1.5">
            <span className="font-mono-num font-medium text-[#0F172A]">
              {formatINR(metrics.activeMonthlyRentRoll)}/mo
            </span>
            <span aria-hidden="true">·</span>
            <span>Active rent roll</span>
          </div>
        </Card>

        <Card padding="md" onClick={() => onOpenService('income', 'all')}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Sale Income (Separated)</span>
            <IndianRupee className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {formatCompactINR(metrics.saleIncome)}
          </p>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] mt-1.5">
            <span className="font-mono-num font-medium text-[#047857]">
              {formatCompactINR(metrics.saleRealized)}
            </span>
            <span aria-hidden="true">·</span>
            <span>Realized milestones</span>
          </div>
        </Card>

        <Card padding="md" onClick={() => onNavigate('properties')}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Portfolio Occupancy</span>
            <Building2 className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {metrics.occupancyPct}%
          </p>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] mt-1.5 tabular-nums">
            <span>
              {metrics.occupiedUnits}/{metrics.totalUnits} units
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {metrics.totalFlats} Flats / {metrics.totalShops} Shops
            </span>
          </div>
        </Card>

        <Card padding="md" onClick={() => onNavigate('land-registration')}>
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Portfolio Footprint &amp; Health</span>
            <Shield className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {serviceHealth.overallScorePct}%
          </p>
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] mt-1.5 tabular-nums">
            <span>{(metrics.totalBuiltUpSqFt / 1000).toFixed(1)}k sq. ft. built</span>
            <span aria-hidden="true">·</span>
            <span>{metrics.totalLandAssets} land parcels</span>
          </div>
        </Card>
      </div>

      {/* Compact Organization Totals Ribbon (All Master Counts Visible at a Glance) */}
      <div className="rounded-[14px] bg-white border border-[#E2E8F0] px-4 py-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[#F1F5F9]">
        <button
          type="button"
          onClick={() => onNavigate('properties')}
          className="text-left sm:px-2 first:pl-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Properties</p>
          <p className="font-mono-num text-base font-semibold text-[#0F172A] group-hover:text-[#047857]">
            {metrics.totalProperties}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('land-registration')}
          className="text-left sm:px-3 pt-2 sm:pt-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Land Assets</p>
          <p className="font-mono-num text-base font-semibold text-[#0F172A] group-hover:text-[#047857]">
            {metrics.totalLandAssets}{' '}
            <span className="text-[11px] font-normal text-[#64748B]">
              ({metrics.independentLandCount} open)
            </span>
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('properties')}
          className="text-left sm:px-3 pt-2 sm:pt-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Floors</p>
          <p className="font-mono-num text-base font-semibold text-[#0F172A] group-hover:text-[#047857]">
            {metrics.totalFloors}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('flat-registration')}
          className="text-left sm:px-3 pt-2 sm:pt-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Flats / Shops</p>
          <p className="font-mono-num text-base font-semibold text-[#0F172A] group-hover:text-[#047857]">
            {metrics.totalFlats} / {metrics.totalShops}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('tenants-shopkeepers')}
          className="text-left sm:px-3 pt-2 sm:pt-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Tenants &amp; Shops</p>
          <p className="font-mono-num text-base font-semibold text-[#047857] group-hover:text-[#065F46]">
            {occupants.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('payment-verifications')}
          className="text-left sm:px-3 pt-2 sm:pt-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Pending Proofs</p>
          <p className="font-mono-num text-base font-semibold text-[#B45309] group-hover:text-[#92400E]">
            {pendingProofs.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('property-managers')}
          className="text-left sm:px-3 pt-2 sm:pt-0 cursor-pointer group"
        >
          <p className="text-[11px] text-[#64748B]">Managers</p>
          <p className="font-mono-num text-base font-semibold text-[#0F172A] group-hover:text-[#047857]">
            {metrics.totalManagers}
          </p>
        </button>
      </div>

      {/* Bento Row 1 (8 + 4): Monthly Rental vs. Sale Trend + Asset Allocation Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card padding="md" className="lg:col-span-8 flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Monthly Rental vs. Sale Income Trend
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Recurring lease income (left axis) tracked strictly separate from outright sales
                (right axis).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F1F5F3] border border-[#E2E8F0]"
                role="group"
                aria-label="Income stream filter"
              >
                {(
                  [
                    { id: 'both', label: 'Both' },
                    { id: 'rental', label: 'Rental' },
                    { id: 'sale', label: 'Sale' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setIncomeMode(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
                      incomeMode === tab.id
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div
                className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F1F5F3] border border-[#E2E8F0]"
                role="group"
                aria-label="Timeframe filter"
              >
                {([6, 12] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTimeframe(m)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-[8px] transition-colors cursor-pointer whitespace-nowrap ${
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
          </div>

          <RevenueTrendChart data={monthlySeries} mode={incomeMode} height={275} />

          <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#047857]" />
                Rental Income (Recurring)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0F172A]" />
                Sale Income (Milestones)
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenService('income', 'all')}
              className="text-[#047857] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Open Full Income Ledger
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-4 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Asset &amp; Land Mix
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Portfolio unit occupancy and land reserves.
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F1F5F3] border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setAllocationTab('units')}
                className={`px-2 py-1 text-xs font-medium rounded-[8px] cursor-pointer ${
                  allocationTab === 'units'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Units
              </button>
              <button
                type="button"
                onClick={() => setAllocationTab('land')}
                className={`px-2 py-1 text-xs font-medium rounded-[8px] cursor-pointer ${
                  allocationTab === 'land'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Land
              </button>
            </div>
          </div>

          <div className="py-2">
            <DonutBreakdownChart
              slices={donutSlices}
              centerValue={
                allocationTab === 'units'
                  ? `${metrics.occupancyPct}%`
                  : `${((metrics.linkedLandSqFt + metrics.reserveLandSqFt) / 1000).toFixed(0)}k`
              }
              centerLabel={allocationTab === 'units' ? 'Occupied' : 'Total sq. ft.'}
            />
          </div>

          <div className="pt-3 border-t border-[#F1F5F9] grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[#64748B]">Built-Up Area</p>
              <p className="font-mono-num font-semibold text-[#0F172A] mt-0.5">
                {metrics.totalBuiltUpSqFt.toLocaleString('en-IN')} sq. ft.
              </p>
            </div>
            <div>
              <p className="text-[#64748B]">Undeveloped Reserve</p>
              <p className="font-mono-num font-semibold text-[#0F172A] mt-0.5">
                {metrics.reserveLandSqFt.toLocaleString('en-IN')} sq. ft.
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Bento Row 2 (7 + 5): Property Comparison Chart + Service Health Command Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card padding="md" className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Property Comparison · Occupancy, Yield &amp; Parking
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Click any property bar to open its detailed floor register and 3D explorer.
              </p>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F1F5F3] border border-[#E2E8F0] shrink-0">
              <button
                type="button"
                onClick={() => setComparisonMetric('utilization')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[8px] cursor-pointer whitespace-nowrap ${
                  comparisonMetric === 'utilization'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Occupancy &amp; Parking
              </button>
              <button
                type="button"
                onClick={() => setComparisonMetric('yield')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[8px] cursor-pointer whitespace-nowrap ${
                  comparisonMetric === 'yield'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Monthly Yield (₹)
              </button>
            </div>
          </div>

          <PropertyComparisonChart
            data={propertyComparison}
            metric={comparisonMetric}
            height={255}
            onSelectProperty={onOpenProperty}
          />

          <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
            {comparisonMetric === 'utilization' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#047857]" />
                  Unit Occupancy %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#0D9488]" />
                  Parking Allocation %
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#047857]" />
                Active Monthly Lease Roll by Property
              </span>
            )}
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Service Health · Tax, Power, Cleaning &amp; Security
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Organization-wide compliance and operational readiness.
              </p>
            </div>
            <span className="font-mono-num text-sm font-semibold text-[#047857] shrink-0">
              {serviceHealth.overallScorePct}% Healthy
            </span>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onOpenService('property-tax', 'all')}
              className="w-full text-left cursor-pointer group"
            >
              <HorizontalProgressMeter
                label="Municipal Property Tax"
                statusText={`${serviceHealth.taxPaidCount}/${serviceHealth.taxTotalCount} Paid (${serviceHealth.taxPaidPct}%)`}
                percent={serviceHealth.taxPaidPct}
                tone={serviceHealth.taxPendingAmount > 0 ? 'amber' : 'emerald'}
                subtext={
                  serviceHealth.taxPendingAmount > 0
                    ? `${formatINR(serviceHealth.taxPendingAmount)} pending assessment`
                    : 'All municipal tax assessments cleared'
                }
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenService('electricity', 'all')}
              className="w-full text-left cursor-pointer group"
            >
              <HorizontalProgressMeter
                label="Electricity Billing & Meter Load"
                statusText={`${serviceHealth.elecPaidCount}/${serviceHealth.elecTotalCount} Paid (${serviceHealth.elecPaidPct}%)`}
                percent={serviceHealth.elecPaidPct}
                tone={serviceHealth.elecDueAmount > 0 ? 'amber' : 'emerald'}
                subtext={`${serviceHealth.elecTotalKwh.toLocaleString('en-IN')} kWh latest cycle · ${
                  serviceHealth.elecDueAmount > 0
                    ? `${formatINR(serviceHealth.elecDueAmount)} due`
                    : 'All meters current'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenService('cleaning', 'all')}
              className="w-full text-left cursor-pointer group"
            >
              <HorizontalProgressMeter
                label="Cleaning & Housekeeping"
                statusText={`${serviceHealth.cleaningCompletedCount}/${serviceHealth.cleaningTotalCount} Completed (${serviceHealth.cleaningPct}%)`}
                percent={serviceHealth.cleaningPct}
                tone={serviceHealth.cleaningPct >= 50 ? 'emerald' : 'amber'}
                subtext="Daily lobbies, retail arcades, and stilt parking zones"
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenService('security', 'all')}
              className="w-full text-left cursor-pointer group"
            >
              <HorizontalProgressMeter
                label="Security Coverage & Guard Posts"
                statusText={`${serviceHealth.securityActivePosts}/${serviceHealth.securityTotalPosts} Active (${serviceHealth.securityGuardsTotal} Guards)`}
                percent={serviceHealth.securityPct}
                tone="emerald"
                subtext="Gate access, CCTV desk, and night perimeter shifts"
              />
            </button>
          </div>
        </Card>
      </div>

      {/* Bento Row 3 (7 + 5): Consolidated Property Table + Executive Attention Queue */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card padding="none" className="xl:col-span-8 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Portfolio Performance Matrix
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Consolidated property metrics, manager ownership, and separated revenue.
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => onNavigate('properties')}
            >
              Manage All
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="px-4 py-3 font-semibold">Property</th>
                  <th className="px-4 py-3 font-semibold">Manager</th>
                  <th className="px-4 py-3 font-semibold text-right">Units</th>
                  <th className="px-4 py-3 font-semibold text-right">Occupancy</th>
                  <th className="px-4 py-3 font-semibold text-right">Monthly Rent</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {properties.map((prop) => {
                  const counts = getPropertyCounts(prop.id);
                  const mgr = getAssignedManagerForProperty(prop.id);
                  const comp = propertyComparison.find((c) => c.propertyId === prop.id);
                  return (
                    <tr
                      key={prop.id}
                      className="hover:bg-[#F8FAFC] transition-colors text-[#0F172A]"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0F172A]">{prop.name}</p>
                        <p className="text-[11px] text-[#64748B]">
                          <span className="font-mono-num text-[#047857]">{prop.id}</span>
                          {' · '}
                          <span className="capitalize">{prop.type}</span>
                          {' · '}
                          <span>{counts.floors} Floors</span>
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[#475569]">
                        <span className="inline-flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                          <span>{mgr ? mgr.name : 'Unassigned'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-[#334155]">
                        {counts.flats}F / {counts.shops}S
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#047857]">
                        {comp?.occupancyPct ?? 0}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#0F172A]">
                        {formatINR(comp?.monthlyRental ?? 0)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenProperty(prop.id)}
                          className="text-[#047857] font-medium hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Inspect &amp; 3D
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card padding="md" className="xl:col-span-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Executive Attention Queue
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Items requiring owner or manager follow-up.
              </p>
            </div>
            <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
          </div>

          {attentionItems.length === 0 ? (
            <p className="text-xs text-[#047857] py-4">
              All leases, municipal tax assessments, and electricity bills are currently clear.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {attentionItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenService(item.service, item.propertyId)}
                  className="w-full py-3 first:pt-0 last:pb-0 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-semibold ${
                        item.severity === 'crimson' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                      }`}
                    >
                      {item.category}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#047857]" />
                  </div>
                  <p className="text-xs font-semibold text-[#0F172A] mt-0.5">{item.title}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 line-clamp-1">{item.detail}</p>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Eight Approved Property Services Directory */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Property Services Directory
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Direct operational access across all eight centralized {BRAND.name} service modules.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Users className="w-3.5 h-3.5" />}
            onClick={() => onNavigate('property-managers')}
          >
            Assign Managers
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SERVICE_DIRECTORY.map((svc) => (
            <Card
              key={svc.key}
              padding="sm"
              onClick={() => onOpenService(svc.key, 'all')}
              className="hover:border-[#047857]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="p-2 rounded-[10px] bg-[#ECFDF5]">{svc.icon}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
              </div>
              <p className="font-display text-sm font-semibold text-[#0F172A] mt-2.5">
                {svc.label}
              </p>
              <p className="text-[11px] text-[#64748B] mt-0.5">{svc.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Executive Summary PDF Print Report Modal */}
      <PdfReportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        reportTitle={`${BRAND.name} — CEO Executive Portfolio Report`}
        reportSubtitle={`Consolidated ${timeframe}-Month Financial Cashflow, Property Utilization & Service Compliance Summary`}
        preparedFor="Vijay Jasuja"
        roleTitle="Builder — Super Admin (Owner)"
        scopeLabel={`All ${metrics.totalProperties} Registered Properties & ${metrics.totalLandAssets} Land Assets`}
        kpis={[
          {
            label: 'Rental Income (12M)',
            value: formatINR(metrics.rentalIncome),
            sublabel: `${formatINR(metrics.activeMonthlyRentRoll)}/mo active roll`,
          },
          {
            label: 'Sale Income (Separated)',
            value: formatCompactINR(metrics.saleIncome),
            sublabel: `${formatCompactINR(metrics.saleRealized)} realized`,
          },
          {
            label: 'Portfolio Occupancy',
            value: `${metrics.occupancyPct}%`,
            sublabel: `${metrics.occupiedUnits}/${metrics.totalUnits} units (${metrics.totalFlats}F · ${metrics.totalShops}S)`,
          },
          {
            label: 'Service Compliance',
            value: `${serviceHealth.overallScorePct}%`,
            sublabel: `${serviceHealth.securityGuardsTotal} active guards · ${serviceHealth.taxPaidCount}/${serviceHealth.taxTotalCount} tax paid`,
          },
        ]}
        sections={[
          {
            id: 'revenue-trend',
            label: `Monthly Rental vs. Sale Income Trend (${timeframe} Months)`,
            content: <RevenueTrendChart data={monthlySeries} mode={incomeMode} height={230} />,
          },
          {
            id: 'property-comparison',
            label: 'Cross-Property Occupancy & Parking Utilization (%)',
            content: (
              <PropertyComparisonChart
                data={propertyComparison}
                metric="utilization"
                height={215}
              />
            ),
          },
          {
            id: 'service-health',
            label: 'Service Compliance Health (Tax, Electricity, Cleaning & Security)',
            content: (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <HorizontalProgressMeter
                  label="Municipal Property Tax"
                  statusText={`${serviceHealth.taxPaidCount}/${serviceHealth.taxTotalCount} Paid (${serviceHealth.taxPaidPct}%)`}
                  percent={serviceHealth.taxPaidPct}
                  tone={serviceHealth.taxPendingAmount > 0 ? 'amber' : 'emerald'}
                />
                <HorizontalProgressMeter
                  label="Electricity Billing"
                  statusText={`${serviceHealth.elecPaidCount}/${serviceHealth.elecTotalCount} Paid (${serviceHealth.elecPaidPct}%)`}
                  percent={serviceHealth.elecPaidPct}
                  tone={serviceHealth.elecDueAmount > 0 ? 'amber' : 'emerald'}
                />
                <HorizontalProgressMeter
                  label="Cleaning Schedules"
                  statusText={`${serviceHealth.cleaningCompletedCount}/${serviceHealth.cleaningTotalCount} Completed (${serviceHealth.cleaningPct}%)`}
                  percent={serviceHealth.cleaningPct}
                  tone="emerald"
                />
                <HorizontalProgressMeter
                  label="Security Coverage"
                  statusText={`${serviceHealth.securityActivePosts}/${serviceHealth.securityTotalPosts} Posts (${serviceHealth.securityGuardsTotal} Guards)`}
                  percent={serviceHealth.securityPct}
                  tone="emerald"
                />
              </div>
            ),
          },
        ]}
        tables={[
          {
            title: 'Property Portfolio Breakdown',
            columns: ['Property', 'Type', 'Manager', 'Units', 'Occupancy', 'Monthly Rent Roll'],
            rows: properties.map((prop) => {
              const counts = getPropertyCounts(prop.id);
              const mgr = getAssignedManagerForProperty(prop.id);
              const comp = propertyComparison.find((c) => c.propertyId === prop.id);
              return [
                `${prop.name} (${prop.id})`,
                prop.type,
                mgr ? mgr.name : 'Unassigned',
                `${counts.flats} Flats / ${counts.shops} Shops`,
                `${comp?.occupancyPct ?? 0}%`,
                formatINR(comp?.monthlyRental ?? 0),
              ];
            }),
          },
        ]}
      />
    </div>
  );
}
