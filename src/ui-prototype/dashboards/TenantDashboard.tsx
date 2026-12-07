import React, { useMemo, useState } from 'react';
import {
  Bell,
  Car,
  FileDown,
  FileSignature,
  FileText,
  Home,
  Landmark,
  MessageSquare,
  ParkingSquare,
  Receipt,
  RefreshCw,
  Send,
  Store,
  Wrench,
  Zap,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatINR } from '../../i18n';
import { ServiceRequestRecord, UserRecord, WorkspaceScreen } from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import {
  CHART_COLORS,
  SeriesPoint,
  SingleSeriesChart,
} from '../analytics/ExecutiveCharts';
import { PdfReportModal } from '../analytics/PdfReportModal';
import { AgreementPdfModal } from '../primitives/AgreementPdfModal';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { Input } from '../primitives/Input';
import { PaymentProofModal, PaymentProofTarget } from '../primitives/PaymentProofModal';
import { ToastMessage } from '../primitives/Toast';

export interface TenantDashboardProps {
  tenantUser: UserRecord;
  onNavigate?: (screen: WorkspaceScreen) => void;
  onToast: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;
}

const MONTH_ORDER = ['Jun 2026', 'Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'];

export function TenantDashboard({ tenantUser, onNavigate, onToast }: TenantDashboardProps) {
  const {
    properties,
    floors,
    subProperties,
    parkingSlots,
    notifications,
    services,
    getAssignedManagerForProperty,
    addServiceRequest,
  } = useJasujaStore();

  const [utilityMetric, setUtilityMetric] = useState<'kwh' | 'amount'>('kwh');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<PaymentProofTarget | null>(null);

  // Service Request Form state
  const [reqCategory, setReqCategory] = useState<ServiceRequestRecord['category']>('Cleaning');
  const [reqPriority, setReqPriority] = useState<ServiceRequestRecord['priority']>('Normal');
  const [reqSummary, setReqSummary] = useState('');

  const isShopkeeper = tenantUser.occupantType === 'shopkeeper';

  const unit = useMemo(
    () =>
      subProperties.find((u) => u.id === tenantUser.tenantUnitId) ??
      subProperties.find((u) => u.propertyId === tenantUser.tenantPropertyId) ??
      subProperties[0],
    [subProperties, tenantUser.tenantUnitId, tenantUser.tenantPropertyId]
  );

  const property = useMemo(
    () => properties.find((p) => p.id === (unit?.propertyId ?? tenantUser.tenantPropertyId)),
    [properties, unit, tenantUser.tenantPropertyId]
  );

  const floor = useMemo(
    () => floors.find((f) => f.id === unit?.floorId),
    [floors, unit]
  );

  const parkingSlot = useMemo(
    () => parkingSlots.find((s) => s.id === unit?.parkingSlotId) ?? null,
    [parkingSlots, unit]
  );

  const agreement = useMemo(
    () =>
      services.rentAgreements.find((a) => a.subPropertyId === unit?.id) ??
      services.rentAgreements.find((a) => a.propertyId === property?.id) ??
      null,
    [services.rentAgreements, unit, property]
  );

  const propertyManager = useMemo(
    () => (property ? getAssignedManagerForProperty(property.id) : null),
    [property, getAssignedManagerForProperty]
  );

  const unitPayments = useMemo(
    () =>
      services.incomeRecords
        .filter((r) => r.category === 'rental' && r.subPropertyId === unit?.id)
        .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate)),
    [services.incomeRecords, unit]
  );

  const rentHistorySeries = useMemo<SeriesPoint[]>(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return unitPayments.slice(-6).map((r) => {
      const mIdx = Number.parseInt(r.recordedDate.slice(5, 7), 10) - 1;
      return {
        label: `${months[mIdx] ?? r.recordedDate.slice(5, 7)} ${r.recordedDate.slice(2, 4)}`,
        value: r.amount,
      };
    });
  }, [unitPayments]);

  // Electricity bills issued by Property Manager strictly for this unit
  const unitElectricity = useMemo(() => {
    return services.electricityRecords
      .filter((e) => e.subPropertyId === unit?.id)
      .sort((a, b) => MONTH_ORDER.indexOf(a.billingMonth) - MONTH_ORDER.indexOf(b.billingMonth));
  }, [services.electricityRecords, unit]);

  // Property tax records assigned to this unit (or property share)
  const unitPropertyTax = useMemo(() => {
    if (!property) return [];
    const exactUnitTax = services.propertyTaxRecords.filter(
      (t) => t.propertyId === property.id && t.subPropertyId === unit?.id
    );
    if (exactUnitTax.length > 0) return exactUnitTax;
    return services.propertyTaxRecords.filter(
      (t) => t.propertyId === property.id && !t.subPropertyId
    );
  }, [services.propertyTaxRecords, property, unit]);

  // Submitted manual payment proofs by this occupant / unit
  const myPaymentProofs = useMemo(
    () =>
      services.paymentProofs.filter(
        (p) => p.submittedByUserId === tenantUser.id || (unit && p.subPropertyId === unit.id)
      ),
    [services.paymentProofs, tenantUser.id, unit]
  );

  const electricitySeries = useMemo<SeriesPoint[]>(
    () =>
      unitElectricity.map((e) => ({
        label: e.billingMonth.replace(' 2026', ''),
        value: utilityMetric === 'kwh' ? e.unitsConsumedKwh : e.amount,
      })),
    [unitElectricity, utilityMetric]
  );

  const latestElectricity = unitElectricity[unitElectricity.length - 1] ?? null;
  const dueElectricityBills = unitElectricity.filter((e) => e.status === 'Due');
  const pendingTaxRecords = unitPropertyTax.filter((t) => t.status === 'Pending');

  const myRequests = useMemo(
    () => services.serviceRequests.filter((r) => r.subPropertyId === unit?.id),
    [services.serviceRequests, unit]
  );

  const mySupportTickets = useMemo(
    () =>
      services.supportTickets.filter(
        (t) =>
          t.raisedByUserId === tenantUser.id ||
          (unit && t.subPropertyId === unit.id)
      ),
    [services.supportTickets, tenantUser.id, unit]
  );
  const activeSupportTicketsCount = mySupportTickets.filter((t) => t.status !== 'Resolved').length;

  // Visitor parking passes allocated strictly by Property Manager
  const myVisitors = useMemo(
    () => services.visitorParkingRecords.filter((v) => v.subPropertyId === unit?.id),
    [services.visitorParkingRecords, unit]
  );

  const totalRentPaid = useMemo(
    () =>
      unitPayments
        .filter((r) => r.status === 'Received')
        .reduce((sum, r) => sum + r.amount, 0),
    [unitPayments]
  );

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const currentMonthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  const currentMonthRentReminder = useMemo(
    () =>
      notifications.find(
        (n) =>
          n.template === 'rent_due_reminder' &&
          (!n.payload.monthKey || n.payload.monthKey === currentMonthKey)
      ) ?? null,
    [notifications, currentMonthKey]
  );

  const currentMonthRentProof = useMemo(
    () =>
      myPaymentProofs.find(
        (p) =>
          p.billType === 'rent' &&
          p.submittedAt.slice(0, 7) === currentMonthKey &&
          p.status !== 'Rejected'
      ) ?? null,
    [myPaymentProofs, currentMonthKey]
  );

  const monthlyRentAmount =
    agreement?.monthlyRent ??
    Math.round(Number(currentMonthRentReminder?.payload.amountPaise ?? 0) / 100);

  const currentMonthRentStatus: 'Paid' | 'Pending Verification' | 'Due' | null =
    monthlyRentAmount <= 0
      ? null
      : currentMonthRentProof?.status === 'Approved'
        ? 'Paid'
        : currentMonthRentProof?.status === 'Pending Verification'
          ? 'Pending Verification'
          : 'Due';

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!property || !unit) return;
    const res = addServiceRequest({
      propertyId: property.id,
      subPropertyId: unit.id,
      requestedBy: tenantUser.displayName,
      category: reqCategory,
      priority: reqPriority,
      summary: reqSummary,
    });
    if (!res.ok) {
      onToast('Could not submit request', res.error, 'error');
      return;
    }
    setReqSummary('');
    onToast('Service request logged', `Ticket ${res.data.id} shared with facility team.`, 'success');
  };

  const unitLabel = unit ? `${unit.type === 'flat' ? 'Flat' : 'Shop'} ${unit.unitNumber}` : 'Unit';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#047857]">{BRAND.name}</span>
            <span aria-hidden="true">·</span>
            <span>{isShopkeeper ? 'Shopkeeper Portal' : 'Resident Tenant Portal'}</span>
            <span aria-hidden="true">·</span>
            <span>{property?.name ?? 'Assigned Property'}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] tracking-tight">
            {tenantUser.displayName} · {unitLabel}
          </h1>
          <p className="text-sm text-[#475569]">
            {property?.address} · Managed by{' '}
            <span className="font-medium text-[#0F172A]">
              {propertyManager ? propertyManager.name : 'Jasuja Group Desk'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start xl:self-auto">
          {onNavigate && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<MessageSquare className="w-4 h-4 text-[#059669]" />}
              onClick={() => onNavigate('support-tickets')}
            >
              Support Tickets{activeSupportTicketsCount > 0 ? ` (${activeSupportTicketsCount})` : ''}
            </Button>
          )}
          {agreement && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FileText className="w-4 h-4 text-[#059669]" />}
              onClick={() => setAgreementModalOpen(true)}
            >
              View Rent Agreement PDF
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            leftIcon={<FileDown className="w-4 h-4" />}
            onClick={() => setPdfModalOpen(true)}
          >
            Export Statement PDF
          </Button>
        </div>
      </div>

      {/* Automated Monthly Rent Reminder Banner */}
      {currentMonthRentStatus === 'Due' && monthlyRentAmount > 0 && property && (
        <Card padding="sm" className="border-[#FDE68A] bg-[#FFFBEB]/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="p-2 rounded-[10px] bg-white border border-[#FDE68A] text-[#B45309] shrink-0">
                <Bell className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0F172A]">
                  Monthly Rent Reminder · {currentMonthRentReminder?.payload.monthLabel ?? currentMonthLabel}
                </p>
                <p className="text-xs text-[#475569] mt-0.5">
                  Monthly rent of{' '}
                  <span className="font-mono-num font-semibold text-[#0F172A]">
                    {formatINR(monthlyRentAmount)}
                  </span>{' '}
                  for {unitLabel} ({property.name})
                  {currentMonthRentReminder?.payload.dueDate
                    ? ` is due by ${currentMonthRentReminder.payload.dueDate}.`
                    : ' is due this month.'}
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Receipt className="w-3.5 h-3.5" />}
              onClick={() =>
                setPaymentTarget({
                  propertyId: property.id,
                  subPropertyId: unit?.id ?? null,
                  billType: 'rent',
                  linkedRecordId: agreement?.id ?? `RENT-${currentMonthKey}`,
                  billLabel: `Monthly Rent · ${currentMonthLabel} · ${unitLabel}`,
                  amount: monthlyRentAmount,
                })
              }
            >
              Pay Monthly Rent
            </Button>
          </div>
        </Card>
      )}

      {/* 4 Tenant / Shopkeeper KPI Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="md" className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Monthly Rent &amp; Agreement</span>
              <FileSignature className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            </div>
            <p className="font-mono-num text-2xl font-semibold text-[#047857] mt-2">
              {agreement ? formatINR(agreement.monthlyRent) : '—'}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {agreement
                ? `${agreement.status} · Ends ${agreement.endDate}`
                : 'Lease details synced with property office'}
            </p>
          </div>
          {agreement && (
            <div className="pt-3 mt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setAgreementModalOpen(true)}
                className="text-xs font-medium text-[#047857] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open PDF</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPaymentTarget({
                    propertyId: agreement.propertyId,
                    subPropertyId: agreement.subPropertyId,
                    billType: 'rent',
                    linkedRecordId: agreement.id,
                    billLabel: `Monthly Rent · ${unitLabel} (${agreement.id})`,
                    amount: agreement.monthlyRent,
                  })
                }
                className="text-xs font-medium text-[#0F172A] hover:text-[#047857] hover:underline cursor-pointer"
              >
                Upload Rent Receipt
              </button>
            </div>
          )}
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>{isShopkeeper ? 'Commercial Shop Area' : 'Leased Residential Space'}</span>
            {unit?.type === 'shop' ? (
              <Store className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            ) : (
              <Home className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            )}
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {unit ? `${unit.carpetAreaSqFt.toLocaleString('en-IN')} sq. ft.` : '—'}
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            {floor?.floorName ?? 'Floor'} · Built-up{' '}
            {unit?.builtUpAreaSqFt.toLocaleString('en-IN')} sq. ft.
          </p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Allocated Parking Bay</span>
            <ParkingSquare className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {parkingSlot ? parkingSlot.slotCode : 'Unassigned'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {parkingSlot
              ? `${parkingSlot.zone} · ${parkingSlot.vehicleType} (${parkingSlot.areaSqFt} sq. ft.)`
              : 'No permanent bay linked'}
          </p>
        </Card>

        <Card padding="md">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Manager-Issued Bills Due</span>
            <Zap className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-2">
            {formatINR(
              dueElectricityBills.reduce((s, e) => s + e.amount, 0) +
                pendingTaxRecords.reduce((s, t) => s + t.assessedAmount, 0)
            )}
          </p>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums">
            {dueElectricityBills.length} electricity · {pendingTaxRecords.length} property tax due
          </p>
        </Card>
      </div>

      {/* Bills & Manual Payment Proof Upload Bento (Electricity + Property Tax + Proofs Tracker) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card padding="md" className="lg:col-span-7 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Pay Monthly Rent, Electricity &amp; Property Tax
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Pay your monthly rent or manager-issued bills via UPI/NEFT/Bank and upload your
                receipt image + UTR reference for verification.
              </p>
            </div>
            <Receipt className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
          </div>

          <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
            {/* Monthly Rent Row */}
            {currentMonthRentStatus && monthlyRentAmount > 0 && property && (
              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="p-2 rounded-[9px] bg-[#ECFDF5] text-[#047857] shrink-0 mt-0.5">
                    <FileSignature className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        Monthly Rent · {currentMonthLabel}
                      </p>
                      <Badge
                        label={currentMonthRentStatus}
                        tone={
                          currentMonthRentStatus === 'Paid'
                            ? 'success'
                            : currentMonthRentStatus === 'Pending Verification'
                              ? 'info'
                              : 'warning'
                        }
                        icon={currentMonthRentStatus === 'Paid' ? 'verified' : 'pending'}
                      />
                    </div>
                    <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                      {unitLabel} ·{' '}
                      <span className="font-semibold text-[#0F172A]">
                        {formatINR(monthlyRentAmount)}
                      </span>
                      {currentMonthRentReminder?.payload.dueDate
                        ? ` · Due ${currentMonthRentReminder.payload.dueDate}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {currentMonthRentStatus === 'Due' ? (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Receipt className="w-3.5 h-3.5" />}
                      onClick={() =>
                        setPaymentTarget({
                          propertyId: property.id,
                          subPropertyId: unit?.id ?? null,
                          billType: 'rent',
                          linkedRecordId: agreement?.id ?? `RENT-${currentMonthKey}`,
                          billLabel: `Monthly Rent · ${currentMonthLabel} · ${unitLabel}`,
                          amount: monthlyRentAmount,
                        })
                      }
                    >
                      Pay &amp; Upload Proof
                    </Button>
                  ) : currentMonthRentStatus === 'Pending Verification' ? (
                    <span className="text-xs font-medium text-[#0F766E]">
                      Awaiting Manager Verification
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[#047857]">Paid</span>
                  )}
                </div>
              </div>
            )}

            {/* Electricity Bills (Manager-added only) */}
            {unitElectricity
              .slice()
              .reverse()
              .slice(0, 3)
              .map((bill) => (
                <div
                  key={bill.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="p-2 rounded-[9px] bg-[#ECFDF5] text-[#047857] shrink-0 mt-0.5">
                      <Zap className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#0F172A]">
                          Electricity · {bill.billingMonth}
                        </p>
                        <Badge
                          label={bill.status}
                          tone={
                            bill.status === 'Paid'
                              ? 'success'
                              : bill.status === 'Pending Verification'
                                ? 'info'
                                : 'warning'
                          }
                          icon={bill.status === 'Paid' ? 'verified' : 'pending'}
                        />
                      </div>
                      <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                        Meter {bill.meterNumber} · {bill.unitsConsumedKwh} kWh ·{' '}
                        <span className="font-semibold text-[#0F172A]">
                          {formatINR(bill.amount)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {bill.status === 'Due' ? (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Receipt className="w-3.5 h-3.5" />}
                        onClick={() =>
                          setPaymentTarget({
                            propertyId: bill.propertyId,
                            subPropertyId: bill.subPropertyId,
                            billType: 'electricity',
                            linkedRecordId: bill.id,
                            billLabel: `${bill.billingMonth} Electricity · ${unitLabel} (${bill.meterNumber})`,
                            amount: bill.amount,
                          })
                        }
                      >
                        Pay &amp; Upload Proof
                      </Button>
                    ) : bill.status === 'Pending Verification' ? (
                      <span className="text-xs font-medium text-[#0F766E]">
                        Awaiting Manager Verification
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#047857]">Paid</span>
                    )}
                  </div>
                </div>
              ))}

            {/* Property Tax Records (Manager-added only) */}
            {unitPropertyTax.map((tax) => (
              <div
                key={tax.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="p-2 rounded-[9px] bg-[#F0FDFA] text-[#0F766E] shrink-0 mt-0.5">
                    <Landmark className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        Property Tax · {tax.assessmentYear}
                      </p>
                      <Badge
                        label={tax.status}
                        tone={
                          tax.status === 'Paid'
                            ? 'success'
                            : tax.status === 'Pending Verification'
                              ? 'info'
                              : 'warning'
                        }
                        icon={tax.status === 'Paid' ? 'verified' : 'pending'}
                      />
                    </div>
                    <p className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                      {tax.municipalAccountNo} · Due {tax.dueDate} ·{' '}
                      <span className="font-semibold text-[#0F172A]">
                        {formatINR(tax.assessedAmount)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {tax.status === 'Pending' ? (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Receipt className="w-3.5 h-3.5" />}
                      onClick={() =>
                        setPaymentTarget({
                          propertyId: tax.propertyId,
                          subPropertyId: tax.subPropertyId ?? unit?.id ?? null,
                          billType: 'property-tax',
                          linkedRecordId: tax.id,
                          billLabel: `Property Tax ${tax.assessmentYear} · ${tax.municipalAccountNo}`,
                          amount: tax.assessedAmount,
                        })
                      }
                    >
                      Pay &amp; Upload Proof
                    </Button>
                  ) : tax.status === 'Pending Verification' ? (
                    <span className="text-xs font-medium text-[#0F766E]">
                      Awaiting Manager Verification
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[#047857]">Paid</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Submitted Payment Proofs Status Tracker */}
        <Card padding="md" className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              My Uploaded Payment Proofs ({myPaymentProofs.length})
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Live status of receipts submitted to your Property Manager.
            </p>
          </div>

          {myPaymentProofs.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4">
              No payment receipts uploaded yet. Select &ldquo;Pay &amp; Upload Proof&rdquo; on any
              due electricity bill or property tax record.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {myPaymentProofs.map((proof) => (
                <div key={proof.id} className="py-3 first:pt-0 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">{proof.billLabel}</p>
                      <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {proof.paymentMode} · {proof.transactionId} · {formatINR(proof.amount)}
                      </p>
                    </div>
                    <Badge
                      label={proof.status}
                      tone={
                        proof.status === 'Approved'
                          ? 'success'
                          : proof.status === 'Rejected'
                            ? 'error'
                            : 'warning'
                      }
                      icon={
                        proof.status === 'Approved'
                          ? 'verified'
                          : proof.status === 'Rejected'
                            ? 'error'
                            : 'pending'
                      }
                    />
                  </div>
                  {proof.reviewedBy && (
                    <p className="text-[11px] text-[#64748B]">
                      Reviewed by {proof.reviewedBy} ({proof.reviewedAt})
                    </p>
                  )}
                  {proof.status === 'Rejected' && (
                    <div className="rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-center justify-between gap-2">
                      <p className="text-[11px] font-medium text-[#991B1B]">
                        Reason: {proof.rejectionReason}
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<RefreshCw className="w-3 h-3" />}
                        onClick={() =>
                          setPaymentTarget({
                            propertyId: proof.propertyId,
                            subPropertyId: proof.subPropertyId,
                            billType: proof.billType,
                            linkedRecordId: proof.linkedRecordId,
                            billLabel: proof.billLabel,
                            amount: proof.amount,
                          })
                        }
                      >
                        Re-upload
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Interactive Analytics Bento (6 + 6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card padding="md" className="lg:col-span-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Rent Payment History (Last 6 Months)
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Recorded monthly lease disbursements for {unitLabel}. YTD settled:{' '}
              <span className="font-mono-num font-semibold text-[#047857]">
                {formatINR(totalRentPaid)}
              </span>
            </p>
          </div>

          <SingleSeriesChart
            data={rentHistorySeries}
            variant="bar"
            color={CHART_COLORS.emerald}
            isCurrency
            seriesLabel="Monthly Rent"
            height={235}
          />

          <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B]">
            <span>Security Deposit Held</span>
            <span className="font-mono-num font-semibold text-[#0F172A]">
              {agreement ? formatINR(agreement.securityDeposit) : '—'}
            </span>
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Electricity Consumption Trend
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Meter {latestElectricity?.meterNumber ?? 'Unit Sub-Meter'} · Manager-billed meter
                usage.
              </p>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F1F5F3] border border-[#E2E8F0] self-start">
              <button
                type="button"
                onClick={() => setUtilityMetric('kwh')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[8px] cursor-pointer ${
                  utilityMetric === 'kwh'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Units (kWh)
              </button>
              <button
                type="button"
                onClick={() => setUtilityMetric('amount')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[8px] cursor-pointer ${
                  utilityMetric === 'amount'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Bill (₹)
              </button>
            </div>
          </div>

          <SingleSeriesChart
            data={electricitySeries}
            variant="area"
            color={CHART_COLORS.teal}
            isCurrency={utilityMetric === 'amount'}
            unitSuffix={utilityMetric === 'kwh' ? ' kWh' : ''}
            seriesLabel={utilityMetric === 'kwh' ? 'Consumption' : 'Electricity Bill'}
            height={235}
          />

          <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B]">
            <span>6-Month Average Consumption</span>
            <span className="font-mono-num font-semibold text-[#0F172A]">
              {unitElectricity.length > 0
                ? `${Math.round(
                    unitElectricity.reduce((s, r) => s + r.unitsConsumedKwh, 0) /
                      unitElectricity.length
                  )} kWh / mo`
                : '—'}
            </span>
          </div>
        </Card>
      </div>

      {/* Bottom Row (6 + 6): Facility Requests + Read-Only Manager-Allocated Visitor Passes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card padding="md" className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Facility &amp; Service Requests
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Log housekeeping, electrical, parking, or security support requests directly to site
                staff.
              </p>
            </div>
            <Wrench className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
          </div>

          <form onSubmit={handleSubmitRequest} className="space-y-3 pb-4 border-b border-[#E2E8F0]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Category</label>
                <select
                  value={reqCategory}
                  onChange={(e) =>
                    setReqCategory(e.target.value as ServiceRequestRecord['category'])
                  }
                  className="min-h-[40px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
                >
                  <option value="Cleaning">Cleaning</option>
                  <option value="Electricity">Electricity</option>
                  <option value="Parking">Parking</option>
                  <option value="Security">Security</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">Priority</label>
                <select
                  value={reqPriority}
                  onChange={(e) =>
                    setReqPriority(e.target.value as ServiceRequestRecord['priority'])
                  }
                  className="min-h-[40px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
                >
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <Input
              label="Request Details"
              placeholder="e.g., Check basement lighting or request visitor parking slot"
              value={reqSummary}
              onChange={(e) => setReqSummary(e.target.value)}
              required
            />

            <Button type="submit" variant="primary" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />}>
              Submit Request
            </Button>
          </form>

          <div className="divide-y divide-[#F1F5F9]">
            {myRequests.length === 0 ? (
              <p className="text-xs text-[#64748B] py-2">No service requests submitted yet.</p>
            ) : (
              myRequests.map((req) => (
                <div key={req.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <p className="text-[11px] text-[#64748B]">
                      <span className="font-mono-num text-[#047857] font-medium">{req.id}</span>
                      {' · '}
                      {req.category}
                      {' · '}
                      {req.createdAt}
                    </p>
                    <p className="text-[#0F172A] font-medium">{req.summary}</p>
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      req.status === 'Resolved'
                        ? 'text-[#047857]'
                        : req.status === 'In Progress'
                          ? 'text-[#B45309]'
                          : 'text-[#0F172A]'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Read-Only Manager-Allocated Visitor Passes (Rule 3: strictly allocated by Property Manager) */}
        <Card padding="md" className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Manager-Allocated Visitor Parking Passes
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Visitor bays are assigned exclusively by your Property Manager (
                {propertyManager?.name ?? 'Property Office'}).
              </p>
            </div>
            <Car className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
          </div>

          <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-[#475569]">
            Need a visitor bay for an upcoming guest or delivery? Submit a{' '}
            <strong>Parking</strong> request on the left or contact{' '}
            <span className="font-medium text-[#0F172A]">
              {propertyManager?.contactNumber ?? 'the property office'}
            </span>
            .
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {myVisitors.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">
                No visitor parking bays have been allocated to {unitLabel} yet.
              </p>
            ) : (
              myVisitors.map((v) => (
                <div key={v.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-[#0F172A]">
                      {v.visitorName} · <span className="font-mono-num">{v.vehicleNumber}</span>
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Bay <span className="font-mono font-semibold text-[#0F172A]">{v.visitorBayCode}</span>{' '}
                      · Allocated by {v.allocatedBy ?? propertyManager?.name ?? 'Property Manager'} ·{' '}
                      {v.checkInTime}
                    </p>
                  </div>
                  <Badge
                    label={v.status}
                    tone={v.status === 'Parked' ? 'info' : 'neutral'}
                    icon={v.status === 'Parked' ? 'pending' : 'verified'}
                  />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Rent Agreement PDF Viewer Modal */}
      <AgreementPdfModal
        agreement={agreementModalOpen ? agreement : null}
        propertyName={property?.name ?? ''}
        unitLabel={unitLabel}
        canReplacePdf={false}
        onClose={() => setAgreementModalOpen(false)}
      />

      {/* Manual Payment Proof Upload Modal */}
      <PaymentProofModal
        target={paymentTarget}
        activeUser={tenantUser}
        onSubmitted={(title, detail) => onToast(title, detail, 'success')}
        onClose={() => setPaymentTarget(null)}
      />

      {/* Tenant Account Statement PDF Print Modal */}
      <PdfReportModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        reportTitle={`${BRAND.name} — ${isShopkeeper ? 'Shopkeeper' : 'Tenant'} Lease & Utility Statement`}
        reportSubtitle={`${unitLabel} · ${property?.name ?? ''} · Rent Payments & Electricity Consumption Summary`}
        preparedFor={tenantUser.displayName}
        roleTitle={tenantUser.roleTitle}
        scopeLabel={`${unitLabel}, ${property?.name ?? ''}`}
        kpis={[
          {
            label: 'Monthly Rent',
            value: agreement ? formatINR(agreement.monthlyRent) : '—',
            sublabel: agreement ? `Ends ${agreement.endDate}` : undefined,
          },
          {
            label: 'YTD Rent Settled',
            value: formatINR(totalRentPaid),
            sublabel: `${unitPayments.filter((p) => p.status === 'Received').length} payments received`,
          },
          {
            label: 'Allocated Parking',
            value: parkingSlot ? parkingSlot.slotCode : 'None',
            sublabel: parkingSlot ? `${parkingSlot.zone} · ${parkingSlot.vehicleType}` : undefined,
          },
          {
            label: 'Latest Electricity',
            value: latestElectricity ? `${latestElectricity.unitsConsumedKwh} kWh` : '—',
            sublabel: latestElectricity ? formatINR(latestElectricity.amount) : undefined,
          },
        ]}
        sections={[
          {
            id: 'tenant-rent',
            label: 'Monthly Rent Payment History (6 Months)',
            content: (
              <SingleSeriesChart
                data={rentHistorySeries}
                variant="bar"
                color={CHART_COLORS.emerald}
                isCurrency
                seriesLabel="Monthly Rent"
                height={205}
              />
            ),
          },
          {
            id: 'tenant-electricity',
            label: 'Unit Electricity Consumption (kWh)',
            content: (
              <SingleSeriesChart
                data={unitElectricity.map((e) => ({
                  label: e.billingMonth.replace(' 2026', ''),
                  value: e.unitsConsumedKwh,
                }))}
                variant="area"
                color={CHART_COLORS.teal}
                unitSuffix=" kWh"
                seriesLabel="Consumption"
                height={205}
              />
            ),
          },
        ]}
        tables={[
          {
            title: 'Recent Rent Ledger Entries',
            columns: ['Reference', 'Date', 'Description', 'Status', 'Amount'],
            rows: unitPayments.slice(-6).map((p) => [
              p.referenceCode,
              p.recordedDate,
              p.title,
              p.status,
              formatINR(p.amount),
            ]),
          },
        ]}
      />
    </div>
  );
}
