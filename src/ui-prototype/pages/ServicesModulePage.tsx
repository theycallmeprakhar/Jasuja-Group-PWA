import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Car,
  FileSignature,
  FileText,
  IndianRupee,
  Landmark,
  ParkingSquare,
  Plus,
  Receipt,
  Search,
  Shield,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatDateIST, formatINR, formatShortId } from '../../i18n';
import {
  IncomeCategory,
  RentAgreementRecord,
  Role,
  ServiceModuleKey,
  UserRecord,
} from '../../mock/types';
import { createServiceRecord, refreshPortfolio, runRentReminders, updateServiceRecord } from '../../services/backendApi';
import { useJasujaStore } from '../../state/JasujaStore';
import { readFileAsDataUrl } from '../../utils/documentHelpers';
import { AgreementPdfModal } from '../primitives/AgreementPdfModal';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { InlineFeedback } from '../primitives/InlineFeedback';
import { Input, Select } from '../primitives/Input';
import { PaymentProofModal, PaymentProofTarget } from '../primitives/PaymentProofModal';

export interface ServicesModulePageProps {
  service: ServiceModuleKey;
  role: Role;
  activeUser?: UserRecord;
  visiblePropertyIds: string[];
  selectedPropertyFilter: string;
  onChangePropertyFilter: (propertyId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const SERVICE_META: Record<
  ServiceModuleKey,
  { title: string; subtitle: string; icon: React.ReactNode }
> = {
  'rent-agreement': {
    title: 'Rent Agreement',
    subtitle: 'View and manage mock rent agreement records linked to registered flats and shops.',
    icon: <FileSignature className="w-5 h-5 text-[#047857]" />,
  },
  income: {
    title: 'Income',
    subtitle: 'Track rental income and sale income separately by property or sub-property.',
    icon: <IndianRupee className="w-5 h-5 text-[#047857]" />,
  },
  cleaning: {
    title: 'Cleaning',
    subtitle: 'Property-level cleaning schedules and housekeeping service records.',
    icon: <Sparkles className="w-5 h-5 text-[#047857]" />,
  },
  security: {
    title: 'Security',
    subtitle: 'Property-level security posts, shift rosters, and guard agency records.',
    icon: <Shield className="w-5 h-5 text-[#047857]" />,
  },
  parking: {
    title: 'Parking',
    subtitle: 'Common parking capacity and permanent bay allocations for flats and shops.',
    icon: <ParkingSquare className="w-5 h-5 text-[#047857]" />,
  },
  'property-tax': {
    title: 'Property Tax',
    subtitle: 'Unified property tax assessment and municipal record registry.',
    icon: <Landmark className="w-5 h-5 text-[#047857]" />,
  },
  'visitor-parking': {
    title: 'Visitor Parking',
    subtitle: 'Dedicated visitor parking log kept strictly separate from permanent allocated bays.',
    icon: <Car className="w-5 h-5 text-[#047857]" />,
  },
  electricity: {
    title: 'Electricity',
    subtitle: 'Property-level common meters and unit-level flat/shop electricity records.',
    icon: <Zap className="w-5 h-5 text-[#047857]" />,
  },
};

export function ServicesModulePage({
  service,
  role,
  activeUser,
  visiblePropertyIds,
  selectedPropertyFilter,
  onChangePropertyFilter,
  onToast,
}: ServicesModulePageProps) {
  const {
    properties,
    subProperties,
    parkingSlots,
    notifications,
    services,
    hydratePortfolio,
    addRentAgreement,
    attachRentAgreementPdf,
    addIncomeRecord,
    addCleaningRecord,
    addSecurityRecord,
    addPropertyTaxRecord,
    addVisitorParkingRecord,
    toggleVisitorParkingExit,
    addElectricityRecord,
  } = useJasujaStore();

  const isBuilder = role === 'builder';
  const isTenant = role === 'tenant';
  const canManageServices = role === 'builder' || role === 'manager';
  const tenantUnitId = activeUser?.tenantUnitId;

  const visibleSet = useMemo(() => new Set(visiblePropertyIds), [visiblePropertyIds]);
  const scopedProperties = useMemo(
    () => properties.filter((p) => visibleSet.has(p.id)),
    [properties, visibleSet]
  );

  // Guard filter if active filter is no longer within allowed property scope
  const effectivePropertyFilter =
    selectedPropertyFilter === 'all' || visibleSet.has(selectedPropertyFilter)
      ? selectedPropertyFilter
      : 'all';

  const [subPropertyFilter, setSubPropertyFilter] = useState<string>('all');
  const [incomeTab, setIncomeTab] = useState<IncomeCategory>('rental');
  const [electricityScopeFilter, setElectricityScopeFilter] = useState<'all' | 'Property' | 'Unit'>('all');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [sendingReminders, setSendingReminders] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);
  const [viewingAgreement, setViewingAgreement] = useState<RentAgreementRecord | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<PaymentProofTarget | null>(null);
  const [agreementPdfDraft, setAgreementPdfDraft] = useState<{
    name: string;
    sizeKb: number;
    url: string;
  } | null>(null);
  const pdfUploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAddOpen(false);
    setFormError(null);
    setFeedback(null);
    setSearch('');
    setSubPropertyFilter('all');
  }, [service]);

  useEffect(() => {
    setSubPropertyFilter('all');
  }, [effectivePropertyFilter]);

  const scopedSubProperties = useMemo(() => {
    return subProperties.filter((u) => {
      if (!visibleSet.has(u.propertyId)) return false;
      if (effectivePropertyFilter !== 'all' && u.propertyId !== effectivePropertyFilter) {
        return false;
      }
      return true;
    });
  }, [subProperties, visibleSet, effectivePropertyFilter]);

  const propertyName = (propertyId: string) =>
    properties.find((p) => p.id === propertyId)?.name ?? propertyId;

  const subPropertyLabel = (subId: string | null) => {
    if (!subId) return 'Property Level';
    const unit = subProperties.find((u) => u.id === subId);
    if (!unit) return subId;
    return `${unit.type === 'flat' ? 'Flat' : 'Shop'} ${unit.unitNumber}`;
  };

  // Default property for Add forms
  const defaultFormPropId =
    effectivePropertyFilter !== 'all'
      ? effectivePropertyFilter
      : scopedProperties[0]?.id ?? '';

  // Form states for quick basic record creation
  const [formPropId, setFormPropId] = useState(defaultFormPropId);
  const [formUnitId, setFormUnitId] = useState('');
  const [fTextA, setFTextA] = useState('');
  const [fTextB, setFTextB] = useState('');
  const [fTextC, setFTextC] = useState('');
  const [fNumA, setFNumA] = useState<number>(0);
  const [fNumB, setFNumB] = useState<number>(0);
  const [fSelectA, setFSelectA] = useState('');
  const [fSelectB, setFSelectB] = useState('');

  const formPropUnits = useMemo(
    () => subProperties.filter((u) => u.propertyId === formPropId),
    [subProperties, formPropId]
  );

  const openAddPanel = () => {
    const propId = defaultFormPropId;
    const firstUnit = subProperties.find((u) => u.propertyId === propId)?.id ?? '';
    setFormPropId(propId);
    setFormUnitId(service === 'property-tax' || service === 'parking' ? '' : firstUnit);
    setFormError(null);
    setAgreementPdfDraft(null);
    setFTextA('');
    setFTextB('');
    setFTextC('');
    setFNumA(0);
    setFNumB(0);
    if (service === 'cleaning') {
      setFSelectA('Daily');
      setFSelectB('Scheduled');
    } else if (service === 'security') {
      setFSelectA('Morning (6 AM–2 PM)');
      setFNumA(2);
    } else if (service === 'parking') {
      setFSelectA('Stilt');
      setFSelectB('4-Wheeler');
      setFNumA(150);
    } else if (service === 'property-tax') {
      setFTextA('FY 2026–27');
      setFSelectA('Pending');
      setFTextC('2026-12-31');
    } else if (service === 'income') {
      setFSelectA(incomeTab);
      setFSelectB('Received');
      setFTextC('2026-12-04');
    } else if (service === 'rent-agreement') {
      setFTextB('2026-12-01');
      setFTextC('2027-11-30');
      setFSelectA('Active');
    } else if (service === 'electricity') {
      setFSelectA('Unit');
      setFTextB('Dec 2026');
      setFSelectB('Due');
    } else if (service === 'visitor-parking') {
      setFTextC('VP-04');
    }
    setAddOpen(true);
  };

  const handleAgreementPdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Please select a valid PDF file (.pdf) for the rent agreement.');
      return;
    }
    setFormError(null);
    try {
      const url = await readFileAsDataUrl(file);
      setAgreementPdfDraft({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        url,
      });
    } catch {
      setFormError('Failed to read selected PDF file.');
    }
  };

  const handleSendRentReminders = async () => {
    setSendingReminders(true);
    setFeedback({ tone: 'info', message: 'Checking unpaid leases and sending rent reminders…' });
    try {
      const result = await runRentReminders();
      refreshPortfolio(hydratePortfolio);
      const summary =
        result.createdCount > 0
          ? `Sent automated rent payment reminder to ${result.createdCount} unpaid tenant${result.createdCount === 1 ? '' : 's'}.`
          : 'All active tenants/shopkeepers have already been reminded or paid for this month.';
      setFeedback({ tone: 'success', message: summary });
      onToast(
        'Monthly rent reminders checked',
        summary,
        'success'
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Please try again';
      setFeedback({ tone: 'error', message: `Reminder dispatch failed: ${msg}` });
      onToast(
        'Unable to send reminders',
        msg,
        'error'
      );
    } finally {
      setSendingReminders(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (service === 'rent-agreement') {
      const res = addRentAgreement({
        propertyId: formPropId,
        subPropertyId: formUnitId,
        occupantName: fTextA,
        monthlyRent: Number(fNumA),
        securityDeposit: Number(fNumB),
        startDate: fTextB || '2026-12-01',
        endDate: fTextC || '2027-11-30',
        status: (fSelectA as 'Active' | 'Expiring Soon' | 'Draft') || 'Active',
        agreementPdfName: agreementPdfDraft?.name,
        agreementPdfSizeKb: agreementPdfDraft?.sizeKb,
        agreementPdfUrl: agreementPdfDraft?.url,
      });
      if (!res.ok) return setFormError(res.error);
      onToast(
        'Rent agreement recorded',
        `${res.data.id} linked to ${subPropertyLabel(res.data.subPropertyId)}${
          agreementPdfDraft ? ` with ${agreementPdfDraft.name}` : ''
        }.`,
        'success'
      );
    } else if (service === 'income') {
      const cat = (fSelectA as IncomeCategory) || incomeTab;
      const res = addIncomeRecord({
        propertyId: formPropId,
        subPropertyId: formUnitId || null,
        category: cat,
        title: fTextA,
        amount: Number(fNumA),
        recordedDate: fTextC || '2026-12-04',
        referenceCode: fTextB,
        status: (fSelectB as 'Received' | 'Scheduled') || 'Received',
      });
      if (!res.ok) return setFormError(res.error);
      setIncomeTab(cat);
      onToast(`${cat === 'rental' ? 'Rental' : 'Sale'} income recorded`, `${res.data.id} · ${formatINR(res.data.amount)}`, 'success');
    } else if (service === 'cleaning') {
      const res = addCleaningRecord({
        propertyId: formPropId,
        zone: fTextA,
        teamOrVendor: fTextB,
        schedule: (fSelectA as 'Daily' | 'Weekly' | 'Deep Clean') || 'Daily',
        lastServicedDate: fTextC || '2026-12-04',
        status: (fSelectB as 'Completed' | 'Scheduled' | 'In Progress') || 'Scheduled',
      });
      if (!res.ok) return setFormError(res.error);
      onToast('Cleaning record added', `${res.data.id} · ${res.data.zone}`, 'success');
    } else if (service === 'security') {
      const res = addSecurityRecord({
        propertyId: formPropId,
        postName: fTextA,
        agencyName: fTextB,
        shift: (fSelectA as 'Morning (6 AM–2 PM)' | 'Evening (2 PM–10 PM)' | 'Night (10 PM–6 AM)') || 'Morning (6 AM–2 PM)',
        guardsOnDuty: Number(fNumA),
        status: 'Active',
      });
      if (!res.ok) return setFormError(res.error);
      onToast('Security record added', `${res.data.id} · ${res.data.postName}`, 'success');
    } else if (service === 'parking') {
      const slotCode = fTextA.trim().toUpperCase();
      if (!formPropId || !slotCode) return setFormError('Property and parking slot code are required.');
      const dupSlot = parkingSlots.some(
        (s) => s.propertyId === formPropId && s.slotCode.toUpperCase() === slotCode
      );
      if (dupSlot) return setFormError(`Parking slot ${slotCode} already exists in this property.`);
      try {
        await createServiceRecord({
          propertyId: formPropId,
          unitId: formUnitId || null,
          module: 'parking',
          status: formUnitId ? 'allocated' : 'available',
          title: slotCode,
          amountPaise: null,
          effectiveAt: new Date().toISOString(),
          data: {
            record: {
              propertyId: formPropId,
              slotCode,
              zone: (fSelectA as 'Basement' | 'Stilt' | 'Open') || 'Stilt',
              vehicleType: (fSelectB as '4-Wheeler' | '2-Wheeler' | 'EV Bay') || '4-Wheeler',
              areaSqFt: Number(fNumA) || 0,
              allocatedSubPropertyId: formUnitId || null,
            },
          },
        });
        refreshPortfolio(hydratePortfolio);
        onToast('Parking bay saved', `${slotCode} registered under ${propertyName(formPropId)}.`, 'success');
      } catch (err) {
        return setFormError(err instanceof Error ? err.message : 'Unable to save parking bay');
      }
    } else if (service === 'property-tax') {
      const res = addPropertyTaxRecord({
        propertyId: formPropId,
        subPropertyId: formUnitId || null,
        assessmentYear: fTextA,
        municipalAccountNo: fTextB,
        assessedAmount: Number(fNumA),
        dueDate: fTextC || '2026-12-31',
        status: (fSelectA as 'Paid' | 'Pending') || 'Pending',
      });
      if (!res.ok) return setFormError(res.error);
      onToast('Property tax record added', `${res.data.id} · ${res.data.assessmentYear}`, 'success');
    } else if (service === 'visitor-parking') {
      const res = addVisitorParkingRecord({
        propertyId: formPropId,
        subPropertyId: formUnitId || null,
        visitorName: fTextA,
        vehicleNumber: fTextB,
        visitorBayCode: fTextC,
        checkInTime: new Intl.DateTimeFormat('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date()),
        allocatedBy: activeUser?.displayName ?? 'Property Manager',
        status: 'Parked',
      });
      if (!res.ok) return setFormError(res.error);
      onToast('Visitor bay allocated', `${res.data.vehicleNumber} assigned to bay ${res.data.visitorBayCode}.`, 'success');
    } else if (service === 'electricity') {
      const scope = (fSelectA as 'Property' | 'Unit') || 'Property';
      const res = addElectricityRecord({
        propertyId: formPropId,
        subPropertyId: scope === 'Unit' ? formUnitId || null : null,
        scope,
        meterNumber: fTextA,
        billingMonth: fTextB || 'Dec 2026',
        unitsConsumedKwh: Number(fNumA),
        amount: Number(fNumB),
        status: (fSelectB as 'Paid' | 'Due') || 'Due',
      });
      if (!res.ok) return setFormError(res.error);
      onToast('Electricity record added', `${res.data.id} · ${res.data.meterNumber}`, 'success');
    }

    setAddOpen(false);
    setFeedback({ tone: 'success', message: `Saved ${meta.title.toLowerCase()} record.` });
  };

  // Helper scope filter
  const matchesContext = (propertyId: string, subPropertyId?: string | null) => {
    if (!visibleSet.has(propertyId)) return false;
    if (effectivePropertyFilter !== 'all' && propertyId !== effectivePropertyFilter) return false;
    if (subPropertyFilter !== 'all' && subPropertyId !== subPropertyFilter) return false;
    return true;
  };

  const q = search.trim().toLowerCase();

  // Filtered datasets per service (strictly unit-scoped for tenants & shopkeepers)
  const filteredRentAgreements = useMemo(
    () =>
      services.rentAgreements.filter(
        (r) =>
          matchesContext(r.propertyId, r.subPropertyId) &&
          (!isTenant || !tenantUnitId || r.subPropertyId === tenantUnitId) &&
          (!q ||
            r.id.toLowerCase().includes(q) ||
            r.occupantName.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q) ||
            subPropertyLabel(r.subPropertyId).toLowerCase().includes(q))
      ),
    [services.rentAgreements, visibleSet, effectivePropertyFilter, subPropertyFilter, isTenant, tenantUnitId, q]
  );

  const scopedIncome = useMemo(
    () =>
      services.incomeRecords.filter((r) => matchesContext(r.propertyId, r.subPropertyId)),
    [services.incomeRecords, visibleSet, effectivePropertyFilter, subPropertyFilter]
  );

  const rentalTotal = useMemo(
    () =>
      scopedIncome
        .filter((r) => r.category === 'rental')
        .reduce((sum, r) => sum + r.amount, 0),
    [scopedIncome]
  );
  const saleTotal = useMemo(
    () =>
      scopedIncome
        .filter((r) => r.category === 'sale')
        .reduce((sum, r) => sum + r.amount, 0),
    [scopedIncome]
  );

  const filteredIncome = useMemo(
    () =>
      scopedIncome.filter(
        (r) =>
          r.category === incomeTab &&
          (!q ||
            r.id.toLowerCase().includes(q) ||
            r.title.toLowerCase().includes(q) ||
            r.referenceCode.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q))
      ),
    [scopedIncome, incomeTab, q]
  );

  const filteredCleaning = useMemo(
    () =>
      services.cleaningRecords.filter(
        (r) =>
          matchesContext(r.propertyId) &&
          (!q ||
            r.id.toLowerCase().includes(q) ||
            r.zone.toLowerCase().includes(q) ||
            r.teamOrVendor.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q))
      ),
    [services.cleaningRecords, visibleSet, effectivePropertyFilter, q]
  );

  const filteredSecurity = useMemo(
    () =>
      services.securityRecords.filter(
        (r) =>
          matchesContext(r.propertyId) &&
          (!q ||
            r.id.toLowerCase().includes(q) ||
            r.postName.toLowerCase().includes(q) ||
            r.agencyName.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q))
      ),
    [services.securityRecords, visibleSet, effectivePropertyFilter, q]
  );

  const filteredParkingSlots = useMemo(
    () =>
      parkingSlots.filter(
        (s) =>
          matchesContext(s.propertyId, s.allocatedSubPropertyId) &&
          (!isTenant || !tenantUnitId || s.allocatedSubPropertyId === tenantUnitId) &&
          (!q ||
            s.slotCode.toLowerCase().includes(q) ||
            s.zone.toLowerCase().includes(q) ||
            propertyName(s.propertyId).toLowerCase().includes(q) ||
            subPropertyLabel(s.allocatedSubPropertyId).toLowerCase().includes(q))
      ),
    [parkingSlots, visibleSet, effectivePropertyFilter, subPropertyFilter, isTenant, tenantUnitId, q]
  );

  const filteredPropertyTax = useMemo(
    () =>
      services.propertyTaxRecords.filter(
        (r) =>
          matchesContext(r.propertyId, r.subPropertyId ?? undefined) &&
          (!isTenant ||
            !tenantUnitId ||
            r.subPropertyId === tenantUnitId ||
            !r.subPropertyId) &&
          (!q ||
            r.id.toLowerCase().includes(q) ||
            r.municipalAccountNo.toLowerCase().includes(q) ||
            r.assessmentYear.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q))
      ),
    [services.propertyTaxRecords, visibleSet, effectivePropertyFilter, subPropertyFilter, isTenant, tenantUnitId, q]
  );

  const filteredVisitorParking = useMemo(
    () =>
      services.visitorParkingRecords.filter(
        (r) =>
          matchesContext(r.propertyId, r.subPropertyId) &&
          (!isTenant || !tenantUnitId || r.subPropertyId === tenantUnitId) &&
          (!q ||
            r.visitorName.toLowerCase().includes(q) ||
            r.vehicleNumber.toLowerCase().includes(q) ||
            r.visitorBayCode.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q))
      ),
    [services.visitorParkingRecords, visibleSet, effectivePropertyFilter, subPropertyFilter, isTenant, tenantUnitId, q]
  );

  const filteredElectricity = useMemo(
    () =>
      services.electricityRecords.filter(
        (r) =>
          matchesContext(r.propertyId, r.subPropertyId) &&
          (!isTenant || !tenantUnitId || r.subPropertyId === tenantUnitId) &&
          (isTenant || electricityScopeFilter === 'all' || r.scope === electricityScopeFilter) &&
          (!q ||
            r.meterNumber.toLowerCase().includes(q) ||
            r.billingMonth.toLowerCase().includes(q) ||
            propertyName(r.propertyId).toLowerCase().includes(q) ||
            subPropertyLabel(r.subPropertyId).toLowerCase().includes(q))
      ),
    [services.electricityRecords, visibleSet, effectivePropertyFilter, subPropertyFilter, isTenant, tenantUnitId, electricityScopeFilter, q]
  );

  const meta = SERVICE_META[service];
  const supportsSubPropertyFilter =
    !isTenant &&
    (service === 'rent-agreement' ||
      service === 'income' ||
      service === 'parking' ||
      service === 'property-tax' ||
      service === 'visitor-parking' ||
      service === 'electricity');

  // Strict operational permissions:
  // - Tenants/shopkeepers CANNOT add electricity bills, property tax, visitor parking, or agreements (pay/view only).
  // - Permanent parking bay creation is Builder — Super Admin only.
  // - Property Managers & Super Admin can add bills, tax assessments, visitor parking allocations, and agreements.
  const canAddInThisModule =
    scopedProperties.length > 0 &&
    (service === 'parking' ? isBuilder : canManageServices);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] inline-flex items-center gap-2.5">
            {meta.icon}
            <span>{meta.title}</span>
          </h1>
          <p className="text-sm text-[#475569] mt-1">{meta.subtitle}</p>
        </div>

        {canAddInThisModule && (
          <div className="flex flex-wrap items-center gap-2">
            {service === 'rent-agreement' && (
              <Button
                variant="secondary"
                leftIcon={<Bell className="w-4 h-4 text-[#B45309]" />}
                disabled={sendingReminders}
                onClick={handleSendRentReminders}
              >
                {sendingReminders ? 'Sending Reminders…' : 'Send Rent Reminders'}
              </Button>
            )}
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openAddPanel}>
              {service === 'parking' ? 'Add Parking Bay' : `Add ${meta.title} Record`}
            </Button>
          </div>
        )}
      </div>

      {feedback && (
        <InlineFeedback
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Scoped Property + Unit Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className={`${supportsSubPropertyFilter ? 'md:col-span-5' : 'md:col-span-7'} relative`}>
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${meta.title.toLowerCase()} records...`}
            aria-label={`Search ${meta.title}`}
            className="min-h-[44px] w-full rounded-[12px] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
          />
        </div>

        <div className={supportsSubPropertyFilter ? 'md:col-span-4' : 'md:col-span-5'}>
          <select
            aria-label="Filter service records by property"
            value={effectivePropertyFilter}
            onChange={(e) => onChangePropertyFilter(e.target.value)}
            className="min-h-[44px] w-full rounded-[12px] bg-white px-3.5 py-2 text-sm text-[#0F172A] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
          >
            <option value="all">
              {isBuilder
                ? `All ${BRAND.name} Properties (${scopedProperties.length})`
                : `All Assigned Properties (${scopedProperties.length})`}
            </option>
            {scopedProperties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.id})
              </option>
            ))}
          </select>
        </div>

        {supportsSubPropertyFilter && (
          <div className="md:col-span-3">
            <select
              aria-label="Filter by flat or shop"
              value={subPropertyFilter}
              onChange={(e) => setSubPropertyFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-[12px] bg-white px-3.5 py-2 text-sm text-[#0F172A] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
            >
              <option value="all">All Flats & Shops</option>
              {scopedSubProperties.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.type === 'flat' ? 'Flat' : 'Shop'} {u.unitNumber} · {propertyName(u.propertyId)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Quick Basic Add Record Drawer */}
      {addOpen && (
        <Card padding="lg" className="border-[#A7F3D0]">
          <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                {service === 'parking' ? 'Add Permanent Parking Bay' : `New ${meta.title} Record`}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Stored in centralized frontend mock state for Phase 1 demonstration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              aria-label="Close form"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F3] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Select
                label="Property *"
                value={formPropId}
                onChange={(e) => {
                  const pid = e.target.value;
                  setFormPropId(pid);
                  setFormUnitId(subProperties.find((u) => u.propertyId === pid)?.id ?? '');
                }}
                options={scopedProperties.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.id})`,
                }))}
              />

              {service === 'rent-agreement' && (
                <>
                  <Select
                    label="Flat / Shop *"
                    value={formUnitId}
                    onChange={(e) => setFormUnitId(e.target.value)}
                    options={
                      formPropUnits.length === 0
                        ? [{ value: '', label: 'No units registered' }]
                        : formPropUnits.map((u) => ({
                            value: u.id,
                            label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}`,
                          }))
                    }
                  />
                  <Input
                    label="Occupant Name *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="e.g. K. Kulkarni"
                    required
                  />
                  <Input
                    label="Monthly Rent (INR) *"
                    type="number"
                    min={1}
                    value={fNumA}
                    onChange={(e) => setFNumA(Number(e.target.value))}
                    required
                  />
                  <Input
                    label="Security Deposit (INR)"
                    type="number"
                    min={0}
                    value={fNumB}
                    onChange={(e) => setFNumB(Number(e.target.value))}
                  />
                  <Select
                    label="Status"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'Active', label: 'Active' },
                      { value: 'Expiring Soon', label: 'Expiring Soon' },
                      { value: 'Draft', label: 'Draft' },
                    ]}
                  />
                  <div className="md:col-span-2 lg:col-span-3 space-y-1.5">
                    <label className="block text-sm font-medium text-[#0F172A]">
                      Attach Signed Rent Agreement PDF
                    </label>
                    <input
                      ref={pdfUploadInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={handleAgreementPdfSelect}
                    />
                    <div className="rounded-[12px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-xs">
                        <FileText className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                        {agreementPdfDraft ? (
                          <span className="font-medium text-[#065F46]">
                            {agreementPdfDraft.name} ({agreementPdfDraft.sizeKb} KB)
                          </span>
                        ) : (
                          <span className="text-[#475569]">
                            Upload official signed PDF rent agreement (.pdf)
                          </span>
                        )}
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Upload className="w-3.5 h-3.5" />}
                        onClick={() => pdfUploadInputRef.current?.click()}
                      >
                        {agreementPdfDraft ? 'Change PDF' : 'Upload PDF'}
                      </Button>
                    </div>
                  </div>
                </>
              )}

              {service === 'income' && (
                <>
                  <Select
                    label="Income Category *"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'rental', label: 'Rental Income' },
                      { value: 'sale', label: 'Sale Income' },
                    ]}
                  />
                  <Select
                    label="Flat / Shop (Optional)"
                    value={formUnitId}
                    onChange={(e) => setFormUnitId(e.target.value)}
                    options={[
                      { value: '', label: 'Property Level' },
                      ...formPropUnits.map((u) => ({
                        value: u.id,
                        label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}`,
                      })),
                    ]}
                  />
                  <Input
                    label="Description *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="e.g. Dec 2026 Lease Receipt"
                    required
                  />
                  <Input
                    label="Amount (INR) *"
                    type="number"
                    min={1}
                    value={fNumA}
                    onChange={(e) => setFNumA(Number(e.target.value))}
                    required
                  />
                  <Input
                    label="Reference Code"
                    value={fTextB}
                    onChange={(e) => setFTextB(e.target.value)}
                    placeholder="e.g. RNT-2026-1201"
                  />
                </>
              )}

              {service === 'cleaning' && (
                <>
                  <Input
                    label="Cleaning Zone *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="e.g. Lobby & Terrace Deck"
                    required
                  />
                  <Input
                    label="Housekeeping Team / Vendor *"
                    value={fTextB}
                    onChange={(e) => setFTextB(e.target.value)}
                    placeholder="e.g. Pune CleanTech Crew"
                    required
                  />
                  <Select
                    label="Schedule"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'Daily', label: 'Daily' },
                      { value: 'Weekly', label: 'Weekly' },
                      { value: 'Deep Clean', label: 'Deep Clean' },
                    ]}
                  />
                  <Select
                    label="Status"
                    value={fSelectB}
                    onChange={(e) => setFSelectB(e.target.value)}
                    options={[
                      { value: 'Scheduled', label: 'Scheduled' },
                      { value: 'In Progress', label: 'In Progress' },
                      { value: 'Completed', label: 'Completed' },
                    ]}
                  />
                </>
              )}

              {service === 'security' && (
                <>
                  <Input
                    label="Security Post *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="e.g. North Gate & Boom Barrier"
                    required
                  />
                  <Input
                    label="Security Agency *"
                    value={fTextB}
                    onChange={(e) => setFTextB(e.target.value)}
                    placeholder="e.g. Vanguard Guard Services"
                    required
                  />
                  <Select
                    label="Shift"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'Morning (6 AM–2 PM)', label: 'Morning (6 AM–2 PM)' },
                      { value: 'Evening (2 PM–10 PM)', label: 'Evening (2 PM–10 PM)' },
                      { value: 'Night (10 PM–6 AM)', label: 'Night (10 PM–6 AM)' },
                    ]}
                  />
                  <Input
                    label="Guards on Duty *"
                    type="number"
                    min={1}
                    value={fNumA}
                    onChange={(e) => setFNumA(Number(e.target.value))}
                    required
                  />
                </>
              )}

              {service === 'parking' && (
                <>
                  <Input
                    label="Parking Slot Code *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="e.g. JC-B03"
                    required
                  />
                  <Select
                    label="Zone"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'Basement', label: 'Basement' },
                      { value: 'Stilt', label: 'Stilt' },
                      { value: 'Open', label: 'Open' },
                    ]}
                  />
                  <Select
                    label="Vehicle Type"
                    value={fSelectB}
                    onChange={(e) => setFSelectB(e.target.value)}
                    options={[
                      { value: '4-Wheeler', label: '4-Wheeler' },
                      { value: '2-Wheeler', label: '2-Wheeler' },
                      { value: 'EV Bay', label: 'EV Bay' },
                    ]}
                  />
                  <Input
                    label={`Bay Area (${BRAND.areaUnit})`}
                    type="number"
                    min={0}
                    value={fNumA}
                    onChange={(e) => setFNumA(Number(e.target.value))}
                  />
                  <Select
                    label="Allocate to Flat / Shop (Optional)"
                    value={formUnitId}
                    onChange={(e) => setFormUnitId(e.target.value)}
                    options={[
                      { value: '', label: 'Unallocated (Available)' },
                      ...formPropUnits.map((u) => ({
                        value: u.id,
                        label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}`,
                      })),
                    ]}
                  />
                </>
              )}

              {service === 'property-tax' && (
                <>
                  <Select
                    label="Flat / Shop Share (Optional)"
                    value={formUnitId}
                    onChange={(e) => setFormUnitId(e.target.value)}
                    options={[
                      { value: '', label: 'Whole Property Assessment' },
                      ...formPropUnits.map((u) => ({
                        value: u.id,
                        label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}`,
                      })),
                    ]}
                  />
                  <Input
                    label="Assessment Year *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="FY 2026–27"
                    required
                  />
                  <Input
                    label="Municipal Account No. *"
                    value={fTextB}
                    onChange={(e) => setFTextB(e.target.value)}
                    placeholder="PMC-XXX-000000"
                    required
                  />
                  <Input
                    label="Assessed Tax (INR) *"
                    type="number"
                    min={1}
                    value={fNumA}
                    onChange={(e) => setFNumA(Number(e.target.value))}
                    required
                  />
                  <Select
                    label="Status"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'Pending', label: 'Pending' },
                      { value: 'Paid', label: 'Paid' },
                    ]}
                  />
                </>
              )}

              {service === 'visitor-parking' && (
                <>
                  <Select
                    label="Visiting Flat / Shop (Optional)"
                    value={formUnitId}
                    onChange={(e) => setFormUnitId(e.target.value)}
                    options={[
                      { value: '', label: 'Common / Society Office' },
                      ...formPropUnits.map((u) => ({
                        value: u.id,
                        label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}`,
                      })),
                    ]}
                  />
                  <Input
                    label="Visitor Name *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="e.g. S. Patil"
                    required
                  />
                  <Input
                    label="Vehicle Number *"
                    value={fTextB}
                    onChange={(e) => setFTextB(e.target.value)}
                    placeholder="MH-12-XX-1234"
                    required
                  />
                  <Input
                    label="Visitor Bay Code *"
                    value={fTextC}
                    onChange={(e) => setFTextC(e.target.value)}
                    placeholder="VP-04"
                    required
                  />
                </>
              )}

              {service === 'electricity' && (
                <>
                  <Select
                    label="Meter Scope *"
                    value={fSelectA}
                    onChange={(e) => setFSelectA(e.target.value)}
                    options={[
                      { value: 'Property', label: 'Property Level (Common Meter)' },
                      { value: 'Unit', label: 'Unit Level (Flat / Shop Meter)' },
                    ]}
                  />
                  {fSelectA === 'Unit' && (
                    <Select
                      label="Flat / Shop *"
                      value={formUnitId}
                      onChange={(e) => setFormUnitId(e.target.value)}
                      options={formPropUnits.map((u) => ({
                        value: u.id,
                        label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber}`,
                      }))}
                    />
                  )}
                  <Input
                    label="Meter Number *"
                    value={fTextA}
                    onChange={(e) => setFTextA(e.target.value)}
                    placeholder="MSEDCL-XX-001"
                    required
                  />
                  <Input
                    label="Billing Month *"
                    value={fTextB}
                    onChange={(e) => setFTextB(e.target.value)}
                    placeholder="Dec 2026"
                    required
                  />
                  <Input
                    label="Units Consumed (kWh) *"
                    type="number"
                    min={0}
                    value={fNumA}
                    onChange={(e) => setFNumA(Number(e.target.value))}
                    required
                  />
                  <Input
                    label="Bill Amount (INR) *"
                    type="number"
                    min={0}
                    value={fNumB}
                    onChange={(e) => setFNumB(Number(e.target.value))}
                    required
                  />
                </>
              )}
            </div>

            {formError && (
              <InlineFeedback
                tone="error"
                message={`Save failed: ${formError}`}
                onDismiss={() => setFormError(null)}
              />
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Record
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* 11.1 RENT AGREEMENT                                                   */}
      {/* ===================================================================== */}
      {service === 'rent-agreement' && (
        <div className="space-y-4">
          {canManageServices && (
            <Card padding="sm" className="border-[#FDE68A] bg-[#FFFBEB]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Bell className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Automated Monthly Rent Reminders
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {notifications.filter((n) => n.template === 'rent_due_reminder').length} reminder(s) active for unpaid monthly rent across {filteredRentAgreements.length} lease(s). Tenants &amp; shopkeepers see a payment reminder banner until their rent receipt is verified.
                  </p>
                </div>
              </div>
            </Card>
          )}
          <Card padding="none" className="overflow-hidden">
          {filteredRentAgreements.length === 0 ? (
            <EmptyServiceState label="No rent agreement records found for this selection." />
          ) : (
            <>
              {(() => {
                const now = new Date();
                const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const isPastDueDate = now.getDate() > 10;

                const getRentStatus = (r: RentAgreementRecord) => {
                  const unitPayments = services.paymentProofs.filter(
                    (p) =>
                      p.billType === 'rent' &&
                      p.subPropertyId === r.subPropertyId &&
                      (p.submittedAt?.startsWith(currentMonthPrefix) || true)
                  );
                  const approved = unitPayments
                    .filter((p) => p.status === 'Approved')
                    .reduce((sum, p) => sum + p.amount, 0);
                  const pending = unitPayments
                    .filter((p) => p.status === 'Pending Verification')
                    .reduce((sum, p) => sum + p.amount, 0);

                  if (r.monthlyRent > 0 && approved >= r.monthlyRent) {
                    return { label: 'Paid', tone: 'success' as const, approved, pending };
                  }
                  if (approved > 0 && approved < r.monthlyRent) {
                    return { label: 'Half / Partial Paid', tone: 'warning' as const, approved, pending };
                  }
                  if (pending > 0) {
                    return { label: 'Pending Verification', tone: 'info' as const, approved, pending };
                  }
                  if (isPastDueDate) {
                    return { label: 'Late Payment', tone: 'error' as const, approved, pending };
                  }
                  return { label: 'Due', tone: 'warning' as const, approved, pending };
                };

                const statuses = filteredRentAgreements.map((r) => ({ r, st: getRentStatus(r) }));
                const paidCount = statuses.filter((x) => x.st.label === 'Paid').length;
                const partialCount = statuses.filter((x) => x.st.label === 'Half / Partial Paid').length;
                const dueCount = statuses.filter((x) => x.st.label === 'Due' || x.st.label === 'Pending Verification').length;
                const lateCount = statuses.filter((x) => x.st.label === 'Late Payment').length;

                return (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <div className="rounded-[10px] bg-white border border-[#E2E8F0] px-3 py-2">
                        <p className="text-[11px] font-medium text-[#64748B]">Paid</p>
                        <p className="font-mono-num text-lg font-semibold text-[#047857]">{paidCount}</p>
                      </div>
                      <div className="rounded-[10px] bg-white border border-[#E2E8F0] px-3 py-2">
                        <p className="text-[11px] font-medium text-[#64748B]">Half / Partial Paid</p>
                        <p className="font-mono-num text-lg font-semibold text-[#B45309]">{partialCount}</p>
                      </div>
                      <div className="rounded-[10px] bg-white border border-[#E2E8F0] px-3 py-2">
                        <p className="text-[11px] font-medium text-[#64748B]">Due / Pending</p>
                        <p className="font-mono-num text-lg font-semibold text-[#0F172A]">{dueCount}</p>
                      </div>
                      <div className="rounded-[10px] bg-white border border-[#E2E8F0] px-3 py-2">
                        <p className="text-[11px] font-medium text-[#64748B]">Late Payment</p>
                        <p className="font-mono-num text-lg font-semibold text-[#DC2626]">{lateCount}</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                            <th className="py-3 px-4">Agreement ID</th>
                            <th className="py-3 px-4">Property</th>
                            <th className="py-3 px-4">Flat / Shop</th>
                            <th className="py-3 px-4">Occupant</th>
                            <th className="py-3 px-4 text-right">Monthly Rent</th>
                            <th className="py-3 px-4 text-right">Deposit</th>
                            <th className="py-3 px-4">Term</th>
                            <th className="py-3 px-4">Lease</th>
                            <th className="py-3 px-4">Rent Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                          {statuses.map(({ r, st }) => (
                            <tr key={r.id} className="hover:bg-[#F8FAFC]">
                              <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                                {formatShortId('AGR', r.id)}
                              </td>
                              <td className="py-3 px-4 font-medium text-[#0F172A]">
                                {propertyName(r.propertyId)}
                              </td>
                              <td className="py-3 px-4 text-[#334155]">
                                {subPropertyLabel(r.subPropertyId)}
                              </td>
                              <td className="py-3 px-4 text-[#0F172A]">{r.occupantName}</td>
                              <td className="py-3 px-4 text-right font-mono-num font-medium">
                                {formatINR(r.monthlyRent)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num text-[#475569]">
                                {formatINR(r.securityDeposit)}
                              </td>
                              <td className="py-3 px-4 font-mono-num text-xs text-[#475569]">
                                {formatDateIST(r.startDate)} – {formatDateIST(r.endDate)}
                              </td>
                              <td className="py-3 px-4">
                                <Badge
                                  label={r.status}
                                  tone={
                                    r.status === 'Active'
                                      ? 'success'
                                      : r.status === 'Expiring Soon'
                                        ? 'warning'
                                        : 'neutral'
                                  }
                                  icon={r.status === 'Active' ? 'verified' : 'calendar'}
                                />
                              </td>
                              <td className="py-3 px-4">
                                <div className="space-y-0.5">
                                  <Badge label={st.label} tone={st.tone} />
                                  {st.label === 'Half / Partial Paid' && (
                                    <p className="text-[11px] font-mono-num text-[#64748B]">
                                      {formatINR(st.approved)} / {formatINR(r.monthlyRent)}
                                    </p>
                                  )}
                                  {(() => {
                                    const latestRejected = services.paymentProofs.find(
                                      (p) =>
                                        p.billType === 'rent' &&
                                        p.subPropertyId === r.subPropertyId &&
                                        p.status === 'Rejected'
                                    );
                                    if (!latestRejected || st.label === 'Paid') return null;
                                    return (
                                      <p className="text-[11px] text-[#B91C1C]">
                                        Rejected: {latestRejected.rejectionReason || 'Re-upload required'}
                                      </p>
                                    );
                                  })()}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {isTenant && st.label !== 'Paid' && (
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() =>
                                        setPaymentTarget({
                                          billType: 'rent',
                                          linkedRecordId: r.id,
                                          propertyId: r.propertyId,
                                          subPropertyId: r.subPropertyId,
                                          billLabel: `Monthly Rent · ${subPropertyLabel(r.subPropertyId)}`,
                                          amount: Math.max(1, r.monthlyRent - st.approved),
                                        })
                                      }
                                    >
                                      Pay Rent
                                    </Button>
                                  )}
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    leftIcon={<FileText className="w-3.5 h-3.5" />}
                                    onClick={() => setViewingAgreement(r)}
                                  >
                                    View PDF
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </>
          )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 11.2 INCOME (Rental Income and Sale Income strictly separated)        */}
      {/* ===================================================================== */}
      {service === 'income' && (
        <div className="space-y-5">
          {/* Separate Category Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card
              padding="md"
              className={incomeTab === 'rental' ? 'border-[#047857]' : undefined}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Rental Income</p>
                  <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-1">
                    {formatINR(rentalTotal)}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    {scopedIncome.filter((r) => r.category === 'rental').length} rental records in
                    current scope
                  </p>
                </div>
                <Button
                  variant={incomeTab === 'rental' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setIncomeTab('rental')}
                >
                  View Rental
                </Button>
              </div>
            </Card>

            <Card
              padding="md"
              className={incomeTab === 'sale' ? 'border-[#047857]' : undefined}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#64748B]">Sale Income</p>
                  <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-1">
                    {formatINR(saleTotal)}
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    {scopedIncome.filter((r) => r.category === 'sale').length} sale records in
                    current scope (tracked separately)
                  </p>
                </div>
                <Button
                  variant={incomeTab === 'sale' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => setIncomeTab('sale')}
                >
                  View Sale
                </Button>
              </div>
            </Card>
          </div>

          <Card padding="none" className="overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                {incomeTab === 'rental' ? 'Rental Income Records' : 'Sale Income Records'} (
                {filteredIncome.length})
              </h2>
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F3] rounded-[10px] border border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setIncomeTab('rental')}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-medium cursor-pointer ${
                    incomeTab === 'rental'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Rental Income
                </button>
                <button
                  type="button"
                  onClick={() => setIncomeTab('sale')}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-medium cursor-pointer ${
                    incomeTab === 'sale'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Sale Income
                </button>
              </div>
            </div>

            {filteredIncome.length === 0 ? (
              <EmptyServiceState
                label={`No ${incomeTab} income records found for this property or sub-property filter.`}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                      <th className="py-3 px-4">Record ID</th>
                      <th className="py-3 px-4">Property</th>
                      <th className="py-3 px-4">Sub-Property</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredIncome.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                          {r.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {propertyName(r.propertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#475569]">
                          {subPropertyLabel(r.subPropertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#0F172A]">{r.title}</td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#64748B]">
                          {r.referenceCode}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#475569]">
                          {formatDateIST(r.recordedDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                          {formatINR(r.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            label={r.status}
                            tone={r.status === 'Received' ? 'success' : 'warning'}
                            icon={r.status === 'Received' ? 'verified' : 'pending'}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 11.3 CLEANING                                                         */}
      {/* ===================================================================== */}
      {service === 'cleaning' && (
        <Card padding="none" className="overflow-hidden">
          {filteredCleaning.length === 0 ? (
            <EmptyServiceState label="No cleaning or housekeeping records found for this selection." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                    <th className="py-3 px-4">Record ID</th>
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Area / Zone</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Team / Vendor</th>
                    <th className="py-3 px-4">Last Serviced</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredCleaning.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                        {formatShortId('AGR', r.id)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">
                        {propertyName(r.propertyId)}
                      </td>
                      <td className="py-3 px-4 text-[#0F172A]">{r.zone}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{r.schedule}</td>
                      <td className="py-3 px-4 text-[#334155]">{r.teamOrVendor}</td>
                      <td className="py-3 px-4 font-mono-num text-xs text-[#475569]">
                        {formatDateIST(r.lastServicedDate)}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          label={r.status}
                          tone={
                            r.status === 'Completed'
                              ? 'success'
                              : r.status === 'In Progress'
                                ? 'info'
                                : 'neutral'
                          }
                          icon={r.status === 'Completed' ? 'verified' : 'pending'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ===================================================================== */}
      {/* 11.4 SECURITY                                                         */}
      {/* ===================================================================== */}
      {service === 'security' && (
        <Card padding="none" className="overflow-hidden">
          {filteredSecurity.length === 0 ? (
            <EmptyServiceState label="No security service records found for this selection." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                    <th className="py-3 px-4">Record ID</th>
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Security Post</th>
                    <th className="py-3 px-4">Agency</th>
                    <th className="py-3 px-4">Shift</th>
                    <th className="py-3 px-4 text-right">Guards</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredSecurity.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                        {formatShortId('AGR', r.id)}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">
                        {propertyName(r.propertyId)}
                      </td>
                      <td className="py-3 px-4 text-[#0F172A]">{r.postName}</td>
                      <td className="py-3 px-4 text-[#334155]">{r.agencyName}</td>
                      <td className="py-3 px-4 text-xs text-[#475569]">{r.shift}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                        {r.guardsOnDuty}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          label={r.status}
                          tone={r.status === 'Active' ? 'success' : 'neutral'}
                          icon={r.status === 'Active' ? 'verified' : 'info'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* ===================================================================== */}
      {/* 11.5 PARKING (Permanent & Allocated Bays linked to Flats & Shops)     */}
      {/* ===================================================================== */}
      {service === 'parking' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(() => {
              const matchingProps = scopedProperties.filter(
                (p) => effectivePropertyFilter === 'all' || p.id === effectivePropertyFilter
              );
              const twoWheelerTotal = matchingProps.reduce(
                (sum, p) => sum + p.twoWheelerParkingSpaces,
                0
              );
              const fourWheelerTotal = matchingProps.reduce(
                (sum, p) => sum + p.fourWheelerParkingSpaces,
                0
              );
              return (
                <Card padding="sm">
                  <p className="text-xs text-[#64748B]">Total Parking Spaces</p>
                  <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
                    {(twoWheelerTotal + fourWheelerTotal).toLocaleString('en-IN')}{' '}
                    <span className="text-xs font-normal text-[#64748B]">
                      ({twoWheelerTotal} 2W · {fourWheelerTotal} 4W)
                    </span>
                  </p>
                </Card>
              );
            })()}
            <Card padding="sm">
              <p className="text-xs text-[#64748B]">Allocated Parking Bays</p>
              <p className="font-mono-num text-xl font-semibold text-[#047857] mt-1">
                {filteredParkingSlots.filter((s) => s.allocatedSubPropertyId !== null).length}
              </p>
            </Card>
            <Card padding="sm">
              <p className="text-xs text-[#64748B]">Available Unallocated Bays</p>
              <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
                {filteredParkingSlots.filter((s) => s.allocatedSubPropertyId === null).length}
              </p>
            </Card>
          </div>

          <Card padding="none" className="overflow-hidden">
            {filteredParkingSlots.length === 0 ? (
              <EmptyServiceState label="No permanent parking slots found for this selection." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                      <th className="py-3 px-4">Slot ID</th>
                      <th className="py-3 px-4">Slot Code</th>
                      <th className="py-3 px-4">Property</th>
                      <th className="py-3 px-4">Zone</th>
                      <th className="py-3 px-4">Vehicle Type</th>
                      <th className="py-3 px-4 text-right">Area ({BRAND.areaUnit})</th>
                      <th className="py-3 px-4">Allocated Flat / Shop</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredParkingSlots.map((slot) => (
                      <tr key={slot.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono-num text-xs text-[#64748B]">
                          {slot.id}
                        </td>
                        <td className="py-3 px-4 font-mono-num font-semibold text-[#0F172A]">
                          {slot.slotCode}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {propertyName(slot.propertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#475569]">{slot.zone}</td>
                        <td className="py-3 px-4 text-[#475569]">{slot.vehicleType}</td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          {slot.areaSqFt.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4">
                          {canManageServices ? (
                            <select
                              aria-label={`Allocate ${slot.slotCode}`}
                              value={slot.allocatedSubPropertyId ?? ''}
                              onChange={async (e) => {
                                const nextUnitId = e.target.value || null;
                                try {
                                  await updateServiceRecord(slot.id, {
                                    propertyId: slot.propertyId,
                                    unitId: nextUnitId,
                                    module: 'parking',
                                    status: nextUnitId ? 'allocated' : 'available',
                                    title: slot.slotCode,
                                    amountPaise: null,
                                    effectiveAt: new Date().toISOString(),
                                    data: {
                                      record: {
                                        ...slot,
                                        allocatedSubPropertyId: nextUnitId,
                                      },
                                    },
                                  });
                                  refreshPortfolio(hydratePortfolio);
                                  onToast(
                                    nextUnitId ? 'Parking allocated' : 'Parking unallocated',
                                    nextUnitId
                                      ? `${slot.slotCode} assigned to ${subPropertyLabel(nextUnitId)}.`
                                      : `${slot.slotCode} marked as available.`,
                                    'success'
                                  );
                                } catch (err) {
                                  onToast(
                                    'Allocation failed',
                                    err instanceof Error ? err.message : 'Unable to update parking allocation',
                                    'error'
                                  );
                                }
                              }}
                              className="min-h-[36px] rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none"
                            >
                              <option value="">Available (Unallocated)</option>
                              {subProperties
                                .filter((u) => u.propertyId === slot.propertyId)
                                .map((u) => (
                                  <option key={u.id} value={u.id}>
                                    {u.type === 'flat' ? 'Flat' : 'Shop'} {u.unitNumber}
                                  </option>
                                ))}
                            </select>
                          ) : slot.allocatedSubPropertyId ? (
                            <Badge
                              label={subPropertyLabel(slot.allocatedSubPropertyId)}
                              tone="success"
                              icon="occupied"
                            />
                          ) : (
                            <Badge label="Available" tone="neutral" icon="vacant" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 11.6 PROPERTY TAX (Single Unified Property Tax Module)                */}
      {/* ===================================================================== */}
      {service === 'property-tax' && (
        <div className="space-y-3">
          {isTenant && (
            <div className="rounded-[12px] bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs text-[#166534]">
              Property tax assessments are issued by your Property Manager. You can pay pending
              assessments by uploading your payment receipt image and UTR reference for manager
              verification.
            </div>
          )}
          <Card padding="none" className="overflow-hidden">
            {filteredPropertyTax.length === 0 ? (
              <EmptyServiceState label="No property tax records found for this selection." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                      <th className="py-3 px-4">Tax ID</th>
                      <th className="py-3 px-4">Property</th>
                      <th className="py-3 px-4">Unit / Scope</th>
                      <th className="py-3 px-4">Assessment Year</th>
                      <th className="py-3 px-4">Municipal Account</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4 text-right">Assessed Amount</th>
                      <th className="py-3 px-4">Status</th>
                      {isTenant && <th className="py-3 px-4 text-right">Payment</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredPropertyTax.map((r) => {
                      const latestProof = services.paymentProofs.find(
                        (p) =>
                          p.billType === 'property-tax' &&
                          p.propertyId === r.propertyId &&
                          (r.subPropertyId ? p.subPropertyId === r.subPropertyId : true)
                      );
                      const effectiveStatus =
                        r.status === 'Paid' || latestProof?.status === 'Approved'
                          ? 'Paid'
                          : latestProof?.status === 'Pending Verification' || r.status === 'Pending Verification'
                            ? 'Pending Verification'
                            : latestProof?.status === 'Rejected'
                              ? 'Rejected'
                              : 'Pending';
                      return (
                      <tr key={r.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                          {r.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {propertyName(r.propertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#334155]">
                          {subPropertyLabel(r.subPropertyId ?? null)}
                        </td>
                        <td className="py-3 px-4 text-[#334155]">{r.assessmentYear}</td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#475569]">
                          {r.municipalAccountNo}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#475569]">
                          {formatDateIST(r.dueDate)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                          {formatINR(r.assessedAmount)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <Badge
                              label={effectiveStatus}
                              tone={
                                effectiveStatus === 'Paid'
                                  ? 'success'
                                  : effectiveStatus === 'Pending Verification'
                                    ? 'info'
                                    : effectiveStatus === 'Rejected'
                                      ? 'error'
                                      : 'warning'
                              }
                              icon={effectiveStatus === 'Paid' ? 'verified' : 'pending'}
                            />
                            {effectiveStatus === 'Rejected' && latestProof?.rejectionReason && (
                              <p className="text-[11px] text-[#B91C1C]">
                                {latestProof.rejectionReason}
                              </p>
                            )}
                          </div>
                        </td>
                        {isTenant && (
                          <td className="py-3 px-4 text-right">
                            {effectiveStatus === 'Pending' || effectiveStatus === 'Rejected' ? (
                              <Button
                                variant="primary"
                                size="sm"
                                leftIcon={<Receipt className="w-3.5 h-3.5" />}
                                onClick={() =>
                                  setPaymentTarget({
                                    propertyId: r.propertyId,
                                    subPropertyId: r.subPropertyId ?? activeUser?.tenantUnitId ?? null,
                                    billType: 'property-tax',
                                    linkedRecordId: r.id,
                                    billLabel: `Property Tax ${r.assessmentYear} · ${r.municipalAccountNo}`,
                                    amount: r.assessedAmount,
                                  })
                                }
                              >
                                {effectiveStatus === 'Rejected' ? 'Re-upload Proof' : 'Pay & Upload Proof'}
                              </Button>
                            ) : r.status === 'Pending Verification' ? (
                              <span className="text-xs font-medium text-[#0F766E]">
                                Under Manager Review
                              </span>
                            ) : (
                              <span className="text-xs text-[#64748B]">Settled</span>
                            )}
                          </td>
                        )}
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 11.7 VISITOR PARKING (Allocated strictly by Property Manager)         */}
      {/* ===================================================================== */}
      {service === 'visitor-parking' && (
        <div className="space-y-3">
          {isTenant && (
            <div className="rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 text-xs text-[#475569]">
              Visitor parking bays are allocated exclusively by your Property Manager. Active and
              past visitor passes assigned to your unit appear below.
            </div>
          )}
          <Card padding="none" className="overflow-hidden">
            {filteredVisitorParking.length === 0 ? (
              <EmptyServiceState label="No visitor parking entries found for this selection." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                      <th className="py-3 px-4">Log ID</th>
                      <th className="py-3 px-4">Property</th>
                      <th className="py-3 px-4">Visiting Unit</th>
                      <th className="py-3 px-4">Visitor Name</th>
                      <th className="py-3 px-4">Vehicle No.</th>
                      <th className="py-3 px-4">Visitor Bay</th>
                      <th className="py-3 px-4">Allocated By</th>
                      <th className="py-3 px-4">Check-in</th>
                      <th className="py-3 px-4">Status</th>
                      {!isTenant && <th className="py-3 px-4 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredVisitorParking.map((r) => (
                      <tr key={r.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                          {r.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {propertyName(r.propertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#475569]">
                          {subPropertyLabel(r.subPropertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#0F172A]">{r.visitorName}</td>
                        <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#0F172A]">
                          {r.vehicleNumber}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#334155]">
                          {r.visitorBayCode}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#475569]">
                          {r.allocatedBy || 'Property Manager'}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#64748B]">
                          {r.checkInTime}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            label={r.status}
                            tone={r.status === 'Parked' ? 'info' : 'neutral'}
                            icon={r.status === 'Parked' ? 'pending' : 'verified'}
                          />
                        </td>
                        {!isTenant && (
                          <td className="py-3 px-4 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleVisitorParkingExit(r.id)}
                            >
                              {r.status === 'Parked' ? 'Mark Exited' : 'Mark Parked'}
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 11.8 ELECTRICITY (Manager adds bills; Tenants pay & upload proof)     */}
      {/* ===================================================================== */}
      {service === 'electricity' && (
        <div className="space-y-4">
          {isTenant ? (
            <div className="rounded-[12px] bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs text-[#166534]">
              Electricity bills below are issued by your Property Manager. Select{' '}
              <strong>Pay &amp; Upload Proof</strong> on any due bill to submit your payment
              receipt image and transaction details for manager verification.
            </div>
          ) : (
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F3] rounded-[12px] border border-[#E2E8F0] w-fit">
              {(['all', 'Property', 'Unit'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setElectricityScopeFilter(sc)}
                  className={`min-h-[36px] px-3 rounded-[9px] text-xs font-medium cursor-pointer ${
                    electricityScopeFilter === sc
                      ? 'bg-white text-[#0F172A] shadow-xs border border-[#E2E8F0]'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {sc === 'all' ? 'All Meters' : `${sc}-Level Meters`}
                </button>
              ))}
            </div>
          )}

          <Card padding="none" className="overflow-hidden">
            {filteredElectricity.length === 0 ? (
              <EmptyServiceState label="No electricity meter records found for this selection." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                      <th className="py-3 px-4">Record ID</th>
                      <th className="py-3 px-4">Property</th>
                      <th className="py-3 px-4">Scope / Unit</th>
                      <th className="py-3 px-4">Meter No.</th>
                      <th className="py-3 px-4">Billing Month</th>
                      <th className="py-3 px-4 text-right">Units (kWh)</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      {isTenant && <th className="py-3 px-4 text-right">Payment</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredElectricity.map((r) => {
                      const latestProof = services.paymentProofs.find(
                        (p) =>
                          p.billType === 'electricity' &&
                          p.propertyId === r.propertyId &&
                          (r.subPropertyId ? p.subPropertyId === r.subPropertyId : true)
                      );
                      const effectiveStatus =
                        r.status === 'Paid' || latestProof?.status === 'Approved'
                          ? 'Paid'
                          : latestProof?.status === 'Pending Verification' || r.status === 'Pending Verification'
                            ? 'Pending Verification'
                            : latestProof?.status === 'Rejected'
                              ? 'Rejected'
                              : 'Due';
                      return (
                      <tr key={r.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                          {r.id}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#0F172A]">
                          {propertyName(r.propertyId)}
                        </td>
                        <td className="py-3 px-4 text-[#334155]">
                          {r.scope === 'Property'
                            ? 'Property Common'
                            : subPropertyLabel(r.subPropertyId)}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-[#475569]">
                          {r.meterNumber}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#475569]">{r.billingMonth}</td>
                        <td className="py-3 px-4 text-right font-mono-num">
                          {r.unitsConsumedKwh.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0F172A]">
                          {formatINR(r.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <Badge
                              label={effectiveStatus}
                              tone={
                                effectiveStatus === 'Paid'
                                  ? 'success'
                                  : effectiveStatus === 'Pending Verification'
                                    ? 'info'
                                    : effectiveStatus === 'Rejected'
                                      ? 'error'
                                      : 'warning'
                              }
                              icon={effectiveStatus === 'Paid' ? 'verified' : 'pending'}
                            />
                            {effectiveStatus === 'Rejected' && latestProof?.rejectionReason && (
                              <p className="text-[11px] text-[#B91C1C]">
                                {latestProof.rejectionReason}
                              </p>
                            )}
                          </div>
                        </td>
                        {isTenant && (
                          <td className="py-3 px-4 text-right">
                            {effectiveStatus === 'Due' || effectiveStatus === 'Rejected' ? (
                              <Button
                                variant="primary"
                                size="sm"
                                leftIcon={<Receipt className="w-3.5 h-3.5" />}
                                onClick={() =>
                                  setPaymentTarget({
                                    propertyId: r.propertyId,
                                    subPropertyId: r.subPropertyId,
                                    billType: 'electricity',
                                    linkedRecordId: r.id,
                                    billLabel: `${r.billingMonth} Electricity · ${subPropertyLabel(r.subPropertyId)} (${r.meterNumber})`,
                                    amount: r.amount,
                                  })
                                }
                              >
                                {effectiveStatus === 'Rejected' ? 'Re-upload Proof' : 'Pay & Upload Proof'}
                              </Button>
                            ) : effectiveStatus === 'Pending Verification' ? (
                              <span className="text-xs font-medium text-[#0F766E]">
                                Under Manager Review
                              </span>
                            ) : (
                              <span className="text-xs text-[#64748B]">Settled</span>
                            )}
                          </td>
                        )}
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Rent Agreement PDF Preview / Replace Modal */}
      <AgreementPdfModal
        agreement={viewingAgreement}
        propertyName={viewingAgreement ? propertyName(viewingAgreement.propertyId) : ''}
        unitLabel={viewingAgreement ? subPropertyLabel(viewingAgreement.subPropertyId) : ''}
        canReplacePdf={canManageServices}
        onReplacePdf={(agreementId, pdf) => {
          attachRentAgreementPdf(agreementId, pdf);
          setViewingAgreement((prev) =>
            prev && prev.id === agreementId
              ? {
                  ...prev,
                  agreementPdfName: pdf.name,
                  agreementPdfSizeKb: pdf.sizeKb,
                  agreementPdfUrl: pdf.url,
                }
              : prev
          );
          onToast('Rent agreement PDF updated', `${pdf.name} attached to ${agreementId}.`, 'success');
        }}
        onClose={() => setViewingAgreement(null)}
      />

      {/* Tenant / Shopkeeper Payment Proof Upload Modal */}
      {activeUser && (
        <PaymentProofModal
          target={paymentTarget}
          activeUser={activeUser}
          onSubmitted={(title, detail) => onToast(title, detail, 'success')}
          onClose={() => setPaymentTarget(null)}
        />
      )}
    </div>
  );
}

function EmptyServiceState({ label }: { label: string }) {
  return (
    <div className="p-10 text-center space-y-2">
      <p className="text-sm font-medium text-[#0F172A]">{label}</p>
      <p className="text-xs text-[#64748B]">
        Adjust the property selector or search query, or add a representative record above.
      </p>
    </div>
  );
}
