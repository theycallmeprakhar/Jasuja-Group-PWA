import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Building2,
  Edit3,
  Eye,
  FileText,
  Home,
  Search,
  Store,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BRAND } from '../../config/brand';
import { OccupantRecord, OccupantType, RentAgreementRecord, UserRecord } from '../../mock/types';
import { createOccupancy, createServiceRecord, deleteOccupancy, getPortfolio, updateOccupancy } from '../../services/backendApi';
import { useJasujaStore } from '../../state/JasujaStore';
import { readFileAsDataUrl } from '../../utils/documentHelpers';
import { AgreementPdfModal } from '../primitives/AgreementPdfModal';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { InlineFeedback } from '../primitives/InlineFeedback';
import { Input, Select } from '../primitives/Input';

export interface TenantsShopkeepersPageProps {
  activeUser: UserRecord;
  visiblePropertyIds: string[];
  onSwitchUser?: (userId: string) => void;
  onToast: (tone: 'success' | 'warning' | 'error' | 'info', title: string, detail?: string) => void;
}

export function TenantsShopkeepersPage({
  activeUser,
  visiblePropertyIds,
  onToast,
}: TenantsShopkeepersPageProps) {
  const {
    properties,
    subProperties,
    occupants,
    pendingUsers,
    services,
    hydratePortfolio,
    attachRentAgreementPdf,
  } = useJasujaStore();

  const [typeFilter, setTypeFilter] = useState<'all' | OccupantType>('all');
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingOccupant, setEditingOccupant] = useState<OccupantRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [viewingAgreement, setViewingAgreement] = useState<RentAgreementRecord | null>(null);

  const visibleProperties = useMemo(
    () => properties.filter((p) => visiblePropertyIds.includes(p.id)),
    [properties, visiblePropertyIds]
  );

  // Onboarding Drawer Form State
  const [occupantType, setOccupantType] = useState<OccupantType>('tenant');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('+91 98230 ');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    visibleProperties[0]?.id ?? ''
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [monthlyRent, setMonthlyRent] = useState<string>('32000');
  const [securityDeposit, setSecurityDeposit] = useState<string>('96000');
  const [startDate, setStartDate] = useState<string>('2026-12-01');
  const [endDate, setEndDate] = useState<string>('2027-11-30');
  const [pdfFileMeta, setPdfFileMeta] = useState<{
    name: string;
    sizeKb: number;
    url: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [detailsOccupant, setDetailsOccupant] = useState<OccupantRecord | null>(null);
  const [paymentBillFilter, setPaymentBillFilter] = useState<'all' | 'rent' | 'electricity' | 'property-tax'>('all');
  const [feedback, setFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Units belonging to selectedPropertyId, prioritized by matching occupantType
  const availableUnitsForProperty = useMemo(() => {
    const propUnits = subProperties.filter((u) => u.propertyId === selectedPropertyId);
    const preferredType = occupantType === 'shopkeeper' ? 'shop' : 'flat';
    return [...propUnits].sort((a, b) => {
      const aMatch = a.type === preferredType ? 0 : 1;
      const bMatch = b.type === preferredType ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      const aVac = a.occupancyStatus === 'vacant' ? 0 : 1;
      const bVac = b.occupancyStatus === 'vacant' ? 0 : 1;
      if (aVac !== bVac) return aVac - bVac;
      return a.unitNumber.localeCompare(b.unitNumber);
    });
  }, [subProperties, selectedPropertyId, occupantType]);

  const effectiveUnitId = useMemo(() => {
    if (availableUnitsForProperty.some((u) => u.id === selectedUnitId)) {
      return selectedUnitId;
    }
    return availableUnitsForProperty[0]?.id ?? '';
  }, [availableUnitsForProperty, selectedUnitId]);

  const visiblePendingUsers = useMemo(
    () => pendingUsers.filter((u) => u.email.trim().toLowerCase() !== BRAND.superAdminEmail),
    [pendingUsers]
  );

  const visibleOccupants = useMemo(
    () => occupants.filter((o) => o.email.trim().toLowerCase() !== BRAND.superAdminEmail),
    [occupants]
  );

  const scopedOccupants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleOccupants.filter((o) => {
      if (!visiblePropertyIds.includes(o.propertyId)) return false;
      if (typeFilter !== 'all' && o.occupantType !== typeFilter) return false;
      if (propertyFilter !== 'all' && o.propertyId !== propertyFilter) return false;
      if (q) {
        const unit = subProperties.find((u) => u.id === o.subPropertyId);
        const prop = properties.find((p) => p.id === o.propertyId);
        const hay = `${o.displayName} ${o.email} ${o.contactNumber} ${unit?.unitNumber ?? ''} ${prop?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleOccupants, visiblePropertyIds, typeFilter, propertyFilter, searchQuery, subProperties, properties]);

  const stats = useMemo(() => {
    const allScoped = visibleOccupants.filter((o) => visiblePropertyIds.includes(o.propertyId));
    const tenantsCount = allScoped.filter((o) => o.occupantType === 'tenant').length;
    const shopkeepersCount = allScoped.filter((o) => o.occupantType === 'shopkeeper').length;
    const withPdfCount = allScoped.filter((o) => {
      const agr = services.rentAgreements.find((a) => a.id === o.agreementId);
      return Boolean(agr?.agreementPdfName || agr?.agreementPdfUrl);
    }).length;
    return {
      total: allScoped.length,
      tenantsCount,
      shopkeepersCount,
      withPdfCount,
    };
  }, [visibleOccupants, visiblePropertyIds, services.rentAgreements]);

  const openOnboardingDrawer = (
    presetType: OccupantType = 'tenant',
    prefill?: { displayName: string; email: string }
  ) => {
    setEditingOccupant(null);
    setOccupantType(presetType);
    setDisplayName(prefill?.displayName ?? '');
    setEmail(prefill?.email ?? '');
    setContactNumber('+91 98230 ');
    const defaultPropId =
      propertyFilter !== 'all' ? propertyFilter : (visibleProperties[0]?.id ?? '');
    setSelectedPropertyId(defaultPropId);
    setSelectedUnitId('');
    setMonthlyRent(presetType === 'shopkeeper' ? '48000' : '32000');
    setSecurityDeposit(presetType === 'shopkeeper' ? '150000' : '96000');
    setPdfFileMeta(null);
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (occ: OccupantRecord) => {
    const agreement = services.rentAgreements.find(
      (a) => a.id === occ.agreementId || a.subPropertyId === occ.subPropertyId
    );
    setEditingOccupant(occ);
    setOccupantType(occ.occupantType);
    setDisplayName(occ.displayName);
    setEmail(occ.email);
    setContactNumber(occ.contactNumber);
    setSelectedPropertyId(occ.propertyId);
    setSelectedUnitId(occ.subPropertyId);
    setMonthlyRent(agreement ? String(agreement.monthlyRent) : '32000');
    setSecurityDeposit(agreement ? String(agreement.securityDeposit) : '96000');
    setStartDate(agreement?.startDate || '2026-12-01');
    setEndDate(agreement?.endDate || '2027-11-30');
    setPdfFileMeta(null);
    setFormError(null);
    setDrawerOpen(true);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Rent agreement upload must be a valid PDF file (.pdf).');
      return;
    }
    setFormError(null);
    try {
      const url = await readFileAsDataUrl(file);
      setPdfFileMeta({
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        url,
      });
    } catch {
      setFormError('Failed to read the selected PDF file.');
    }
  };

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (email.trim().toLowerCase() === BRAND.superAdminEmail) {
      setFormError('The Builder — Super Admin account cannot be mapped as a tenant or shopkeeper.');
      return;
    }
    if (!selectedPropertyId || !visiblePropertyIds.includes(selectedPropertyId)) {
      setFormError('Select a property within your assigned scope.');
      return;
    }
    if (!effectiveUnitId) {
      setFormError('Select a flat or shop unit to link with this occupant.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        occupantType,
        displayName,
        email,
        contactNumber,
        propertyId: selectedPropertyId,
        unitId: effectiveUnitId,
        monthlyRentPaise: Math.round(Number(monthlyRent) * 100),
        securityDepositPaise: Math.round(Number(securityDeposit) * 100),
        startsAt: startDate,
        endsAt: endDate,
      };
      setFeedback({
        tone: 'info',
        message: editingOccupant ? `Saving changes for ${displayName}…` : `Onboarding ${displayName}…`,
      });
      if (editingOccupant) {
        await updateOccupancy(editingOccupant.id, payload);
      } else {
        await createOccupancy(payload);
      }
      if (pdfFileMeta) {
        await createServiceRecord({
          propertyId: selectedPropertyId,
          unitId: effectiveUnitId,
          module: 'rent-agreement',
          status: 'Active',
          title: `${displayName} · Rent Agreement`,
          amountPaise: Math.round(Number(monthlyRent) * 100),
          effectiveAt: new Date().toISOString(),
          data: {
            record: {
              id: editingOccupant?.agreementId ?? `AGR-${Date.now()}`,
              propertyId: selectedPropertyId,
              subPropertyId: effectiveUnitId,
              occupantName: displayName,
              monthlyRent: Number(monthlyRent),
              securityDeposit: Number(securityDeposit),
              startDate,
              endDate,
              status: 'Active',
              agreementPdfName: pdfFileMeta.name,
              agreementPdfSizeKb: pdfFileMeta.sizeKb,
              agreementPdfUrl: pdfFileMeta.url,
            },
          },
        });
      }
      hydratePortfolio(await getPortfolio());
      setFeedback({
        tone: 'success',
        message: editingOccupant
          ? `Saved changes for ${displayName}.`
          : `Added ${displayName} to unit registry.`,
      });
      onToast(
        'success',
        editingOccupant
          ? `${occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Tenant'} updated`
          : `${occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Tenant'} onboarded`,
        editingOccupant
          ? `${displayName}'s unit and lease details have been updated.`
          : `${displayName} is linked to the unit. Portal access activates when they register with ${email}.`
      );
      setDrawerOpen(false);
      setEditingOccupant(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to save occupant';
      setFormError(msg);
      setFeedback({ tone: 'error', message: `Save failed: ${msg}` });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOccupant = async (occ: OccupantRecord) => {
    if (!window.confirm(`Remove "${occ.displayName}" from this unit?`)) {
      return;
    }
    setDeletingId(occ.id);
    setFeedback({ tone: 'info', message: `Removing ${occ.displayName}…` });
    try {
      await deleteOccupancy(occ.id);
      hydratePortfolio(await getPortfolio());
      setFeedback({ tone: 'success', message: `Removed ${occ.displayName}.` });
      onToast('info', 'Occupant removed', `${occ.displayName} was removed from the registry.`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to remove occupant';
      setFeedback({ tone: 'error', message: `Delete failed: ${msg}` });
      onToast('error', 'Delete failed', msg);
    } finally {
      setDeletingId(null);
    }
  };

  const viewingPropName = viewingAgreement
    ? (properties.find((p) => p.id === viewingAgreement.propertyId)?.name ?? viewingAgreement.propertyId)
    : '';
  const viewingUnit = viewingAgreement
    ? subProperties.find((u) => u.id === viewingAgreement.subPropertyId)
    : null;
  const viewingUnitLabel = viewingUnit
    ? `${viewingUnit.type === 'flat' ? 'Flat' : 'Shop'} ${viewingUnit.unitNumber}`
    : '';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#047857]">
            {activeUser.role === 'builder'
              ? 'Organization-Wide Occupant Registry'
              : 'Assigned Properties Occupant Registry'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] mt-1">
            Tenants &amp; Shopkeepers
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Onboard residential tenants and commercial shopkeepers, link them to registered units,
            and attach signed rent agreement PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Store className="w-4 h-4" />}
            onClick={() => openOnboardingDrawer('shopkeeper')}
          >
            Add Shopkeeper
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<UserPlus className="w-4 h-4" />}
            onClick={() => openOnboardingDrawer('tenant')}
          >
            Add Tenant / Shopkeeper
          </Button>
        </div>
      </div>

      {feedback && (
        <InlineFeedback
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Total Active Occupants</p>
          <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">
            {stats.total}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Portal login enabled</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Residential Tenants</p>
          <p className="font-mono text-2xl font-semibold text-[#047857] tabular-nums mt-1">
            {stats.tenantsCount}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Linked to registered flats</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Commercial Shopkeepers</p>
          <p className="font-mono text-2xl font-semibold text-[#0F766E] tabular-nums mt-1">
            {stats.shopkeepersCount}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Linked to commercial shops</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs font-medium text-[#64748B]">Agreement PDFs on File</p>
          <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">
            {stats.withPdfCount}/{stats.total}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Viewable &amp; downloadable</p>
        </Card>
      </div>

      {/* Newly Registered Accounts Waiting for Unit Link */}
      {visiblePendingUsers.length > 0 && (
        <Card padding="md" className="border-[#A7F3D0] bg-[#ECFDF5]/50 space-y-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0F172A]">
              Registered Accounts Waiting to Be Linked ({visiblePendingUsers.length})
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              These users signed up on the portal and can now be linked directly to a flat or shop unit.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {visiblePendingUsers.map((pending) => (
              <div
                key={pending.userId}
                className="rounded-[12px] bg-white border border-[#E2E8F0] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">{pending.name}</p>
                  <p className="text-xs text-[#64748B] font-mono truncate">{pending.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      openOnboardingDrawer('tenant', {
                        displayName: pending.name,
                        email: pending.email,
                      })
                    }
                  >
                    Link Flat
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() =>
                      openOnboardingDrawer('shopkeeper', {
                        displayName: pending.name,
                        email: pending.email,
                      })
                    }
                  >
                    Link Shop
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filters & Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex rounded-[10px] bg-[#F1F5F3] p-1 border border-[#E2E8F0] self-start">
            {(
              [
                { id: 'all', label: 'All Occupants' },
                { id: 'tenant', label: 'Tenants' },
                { id: 'shopkeeper', label: 'Shopkeepers' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-white text-[#065F46] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {visibleProperties.length > 1 && (
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value)}
                aria-label="Filter by property"
                className="min-h-[40px] rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] focus:border-[#047857] focus:outline-none"
              >
                <option value="all">All Visible Properties ({visibleProperties.length})</option>
                {visibleProperties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search
                className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, unit, email..."
                className="min-h-[40px] w-full rounded-[10px] border border-[#CBD5E1] bg-white pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#047857] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {scopedOccupants.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#0F172A]">
              No matching tenants or shopkeepers found.
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Use &ldquo;Add Tenant / Shopkeeper&rdquo; to onboard a new occupant with instant portal
              access and rent agreement PDF.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-4">Occupant</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Property &amp; Unit</th>
                  <th className="py-3 px-4">Monthly Rent</th>
                  <th className="py-3 px-4">Rent Agreement PDF</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {scopedOccupants.map((occ) => {
                  const prop = properties.find((p) => p.id === occ.propertyId);
                  const unit = subProperties.find((u) => u.id === occ.subPropertyId);
                  const agreement = services.rentAgreements.find(
                    (a) => a.id === occ.agreementId || a.subPropertyId === occ.subPropertyId
                  );
                  return (
                    <tr key={occ.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#0F172A]">{occ.displayName}</p>
                        <p className="text-xs text-[#64748B] font-mono">
                          {occ.email} · {occ.contactNumber}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155]">
                          {occ.occupantType === 'shopkeeper' ? (
                            <Store className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                          ) : (
                            <Home className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                          )}
                          <span>
                            {occ.occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Resident Tenant'}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#0F172A] flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>{prop?.name ?? occ.propertyId}</span>
                        </p>
                        <p className="text-xs text-[#64748B] font-mono">
                          {unit
                            ? `${unit.type === 'flat' ? 'Flat' : 'Shop'} ${unit.unitNumber}`
                            : occ.subPropertyId}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        {agreement ? (
                          <div>
                            <p className="font-mono font-semibold text-[#0F172A] tabular-nums">
                              ₹{agreement.monthlyRent.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                              Ends {agreement.endDate}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {agreement && (agreement.agreementPdfName || agreement.agreementPdfUrl) ? (
                          <button
                            type="button"
                            onClick={() => setViewingAgreement(agreement)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#047857] hover:text-[#065F46] hover:underline cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[180px]">
                              {agreement.agreementPdfName || `${agreement.id}.pdf`}
                            </span>
                          </button>
                        ) : (
                          <Badge label="No Agreement" tone="warning" icon="warning" />
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {agreement && (agreement.agreementPdfName || agreement.agreementPdfUrl) && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setViewingAgreement(agreement)}
                            >
                              PDF
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setPaymentBillFilter('all');
                              setDetailsOccupant(occ);
                            }}
                          >
                            Details
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                            onClick={() => openEditDrawer(occ)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Trash2 className="w-3.5 h-3.5 text-[#DC2626]" />}
                            onClick={() => void handleDeleteOccupant(occ)}
                            disabled={deletingId === occ.id}
                            className="text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            {deletingId === occ.id ? 'Deleting…' : 'Delete'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Slide-Over Onboarding Drawer */}
      {drawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="onboard-occupant-title"
          >
            <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-[#E2E8F0] flex flex-col">
              <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
                <div>
                  <h2
                    id="onboard-occupant-title"
                    className="font-display text-lg font-semibold text-[#0F172A]"
                  >
                    {editingOccupant
                      ? `Edit ${occupantType === 'shopkeeper' ? 'Shopkeeper' : 'Tenant'}`
                      : 'Add New Tenant or Shopkeeper'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Links occupant to a unit, attaches Rent Agreement PDF, and activates instant
                    portal login.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close onboarding drawer"
                  className="p-2 rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleOnboardSubmit}
                className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
              >
                {!editingOccupant && visiblePendingUsers.length > 0 && (
                  <Select
                    label="Select Registered Account (optional)"
                    value={
                      visiblePendingUsers.find(
                        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
                      )?.userId ?? ''
                    }
                    onChange={(e) => {
                      const picked = visiblePendingUsers.find((u) => u.userId === e.target.value);
                      if (!picked) return;
                      setDisplayName(picked.name);
                      setEmail(picked.email);
                    }}
                    options={[
                      { value: '', label: 'Choose a newly signed-up user or enter manually below…' },
                      ...visiblePendingUsers.map((u) => ({
                        value: u.userId,
                        label: `${u.name} (${u.email})`,
                      })),
                    ]}
                  />
                )}

                {/* Occupant Type Toggle */}
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                    Occupant Role
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setOccupantType('tenant')}
                      className={`min-h-[48px] rounded-[12px] border px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                        occupantType === 'tenant'
                          ? 'bg-[#ECFDF5] border-[#047857] text-[#065F46]'
                          : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold">Resident Tenant</p>
                        <p className="text-[11px] opacity-80">Residential flat lessee</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOccupantType('shopkeeper')}
                      className={`min-h-[48px] rounded-[12px] border px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                        occupantType === 'shopkeeper'
                          ? 'bg-[#ECFDF5] border-[#047857] text-[#065F46]'
                          : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold">Commercial Shopkeeper</p>
                        <p className="text-[11px] opacity-80">Retail / shop lessee</p>
                      </div>
                    </button>
                  </div>
                </div>

                <Input
                  label={
                    occupantType === 'shopkeeper'
                      ? 'Shopkeeper / Business Name'
                      : 'Tenant Full Name'
                  }
                  placeholder={
                    occupantType === 'shopkeeper'
                      ? 'e.g. Pune Artisan Roasters (Rohan Kulkarni)'
                      : 'e.g. Sneha Deshpande'
                  }
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Portal Login Email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <Input
                    label="Contact Number"
                    placeholder="+91 98230 00000"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Select
                    label="Property"
                    value={selectedPropertyId}
                    onChange={(e) => {
                      setSelectedPropertyId(e.target.value);
                      setSelectedUnitId('');
                    }}
                    options={visibleProperties.map((p) => ({
                      value: p.id,
                      label: p.name,
                    }))}
                  />
                  <Select
                    label={occupantType === 'shopkeeper' ? 'Shop / Unit' : 'Flat / Unit'}
                    value={effectiveUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    options={
                      availableUnitsForProperty.length > 0
                        ? availableUnitsForProperty.map((u) => ({
                            value: u.id,
                            label: `${u.type === 'flat' ? 'Flat' : 'Shop'} ${u.unitNumber} (${u.occupancyStatus})`,
                          }))
                        : [{ value: '', label: 'No units in this property' }]
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Monthly Rent (₹)"
                    type="number"
                    min={1}
                    value={monthlyRent}
                    onChange={(e) => setMonthlyRent(e.target.value)}
                    required
                  />
                  <Input
                    label="Security Deposit (₹)"
                    type="number"
                    min={0}
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Lease Start Date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                  <Input
                    label="Lease End Date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>

                {/* Rent Agreement PDF Upload */}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#0F172A]">
                    Rent Agreement PDF Document
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={handlePdfUpload}
                  />
                  <div className="rounded-[12px] border border-dashed border-[#94A3B8] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="p-2 rounded-[10px] bg-white border border-[#E2E8F0] text-[#047857] shrink-0">
                        <FileText className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        {pdfFileMeta ? (
                          <>
                            <p className="text-xs font-semibold text-[#065F46] truncate">
                              {pdfFileMeta.name}
                            </p>
                            <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                              {pdfFileMeta.sizeKb} KB · Attached &amp; ready
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-xs font-medium text-[#0F172A]">
                              Upload signed Rent Agreement (.pdf)
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              Optional now — can also be uploaded or replaced later.
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Upload className="w-3.5 h-3.5" />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {pdfFileMeta ? 'Change PDF' : 'Choose PDF'}
                    </Button>
                  </div>
                </div>

                {submitting && (
                  <InlineFeedback
                    tone="info"
                    message={editingOccupant ? 'Saving occupant changes…' : 'Onboarding occupant…'}
                  />
                )}

                {formError && (
                  <InlineFeedback
                    tone="error"
                    message={`Save failed: ${formError}`}
                    onDismiss={() => setFormError(null)}
                  />
                )}

                <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
                  <Button
                    variant="secondary"
                    size="md"
                    disabled={submitting}
                    onClick={() => setDrawerOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submitting}
                    leftIcon={editingOccupant ? <Edit3 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  >
                    {submitting
                      ? 'Saving…'
                      : editingOccupant
                        ? 'Save Changes'
                        : 'Onboard & Create Portal Login'}
                  </Button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Occupant Details & Payment History Modal */}
      {detailsOccupant &&
        createPortal(
          (() => {
            const prop = properties.find((p) => p.id === detailsOccupant.propertyId);
            const unit = subProperties.find((u) => u.id === detailsOccupant.subPropertyId);
            const agreement = services.rentAgreements.find(
              (a) => a.id === detailsOccupant.agreementId || a.subPropertyId === detailsOccupant.subPropertyId
            );
            const occupantPayments = services.paymentProofs.filter(
              (p) =>
                p.subPropertyId === detailsOccupant.subPropertyId ||
                p.submittedByName.toLowerCase() === detailsOccupant.displayName.toLowerCase()
            );
            const filteredPayments =
              paymentBillFilter === 'all'
                ? occupantPayments
                : occupantPayments.filter((p) => p.billType === paymentBillFilter);

            const chartData = (['rent', 'electricity', 'property-tax'] as const).map((bt) => {
              const rows = occupantPayments.filter((p) => p.billType === bt);
              return {
                category: bt === 'rent' ? 'Rent' : bt === 'electricity' ? 'Electricity' : 'Property Tax',
                Approved: rows.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.amount, 0),
                Pending: rows.filter((r) => r.status === 'Pending Verification').reduce((s, r) => s + r.amount, 0),
                Rejected: rows.filter((r) => r.status === 'Rejected').reduce((s, r) => s + r.amount, 0),
              };
            });

            return (
              <div
                className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
                role="dialog"
                aria-modal="true"
                aria-labelledby="occupant-details-title"
              >
                <div className="w-full max-w-4xl max-h-[92vh] rounded-[16px] bg-white border border-[#E2E8F0] shadow-2xl flex flex-col overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
                    <div>
                      <h2
                        id="occupant-details-title"
                        className="font-display text-lg font-semibold text-[#0F172A]"
                      >
                        {detailsOccupant.displayName}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {detailsOccupant.occupantType === 'shopkeeper' ? 'Commercial Shopkeeper' : 'Resident Tenant'} ·{' '}
                        {prop?.name ?? detailsOccupant.propertyId} ·{' '}
                        {unit ? `${unit.type === 'flat' ? 'Flat' : 'Shop'} ${unit.unitNumber}` : detailsOccupant.subPropertyId}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const target = detailsOccupant;
                          setDetailsOccupant(null);
                          openEditDrawer(target);
                        }}
                      >
                        Edit Details
                      </Button>
                      <button
                        type="button"
                        onClick={() => setDetailsOccupant(null)}
                        aria-label="Close occupant details"
                        className="p-2 rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    {/* Contact & Lease Summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                        <p className="text-[#64748B]">Contact</p>
                        <p className="font-medium text-[#0F172A] mt-0.5 truncate">{detailsOccupant.email}</p>
                        <p className="font-mono text-[#475569]">{detailsOccupant.contactNumber}</p>
                      </div>
                      <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                        <p className="text-[#64748B]">Monthly Rent</p>
                        <p className="font-mono text-sm font-semibold text-[#0F172A] mt-0.5">
                          {agreement ? `₹${agreement.monthlyRent.toLocaleString('en-IN')}` : '—'}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                        <p className="text-[#64748B]">Security Deposit</p>
                        <p className="font-mono text-sm font-semibold text-[#0F172A] mt-0.5">
                          {agreement ? `₹${agreement.securityDeposit.toLocaleString('en-IN')}` : '—'}
                        </p>
                      </div>
                      <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                        <p className="text-[#64748B]">Lease Term</p>
                        <p className="font-mono text-xs font-medium text-[#0F172A] mt-0.5">
                          {agreement ? `${agreement.startDate} – ${agreement.endDate}` : '—'}
                        </p>
                      </div>
                    </div>

                    {/* Small Graphical Representation */}
                    <Card padding="md" className="space-y-2">
                      <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                        Payment Breakdown (Rent, Electricity &amp; Property Tax)
                      </h3>
                      <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="Approved" fill="#047857" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Pending" fill="#D97706" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Rejected" fill="#DC2626" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>

                    {/* Payment History Table with Filter */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                          Payment History ({filteredPayments.length})
                        </h3>
                        <div className="inline-flex rounded-[10px] bg-[#F1F5F9] p-1 border border-[#E2E8F0]">
                          {(
                            [
                              { id: 'all', label: 'All' },
                              { id: 'rent', label: 'Rent' },
                              { id: 'electricity', label: 'Electricity Bill' },
                              { id: 'property-tax', label: 'Property Tax' },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setPaymentBillFilter(tab.id)}
                              className={`px-2.5 py-1 rounded-[8px] text-xs font-medium cursor-pointer transition-colors ${
                                paymentBillFilter === tab.id
                                  ? 'bg-white text-[#047857] shadow-xs'
                                  : 'text-[#475569] hover:text-[#0F172A]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {filteredPayments.length === 0 ? (
                        <div className="rounded-[12px] border border-dashed border-[#CBD5E1] p-6 text-center text-xs text-[#64748B]">
                          No payment records found for this filter.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-[12px] border border-[#E2E8F0]">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-medium">
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Bill Type</th>
                                <th className="py-2.5 px-3 text-right">Amount</th>
                                <th className="py-2.5 px-3">Mode</th>
                                <th className="py-2.5 px-3">UTR / Ref</th>
                                <th className="py-2.5 px-3">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2E8F0]">
                              {filteredPayments.map((p) => (
                                <tr key={p.id} className="hover:bg-[#F8FAFC]">
                                  <td className="py-2.5 px-3 font-mono text-[#475569]">{p.paymentDate}</td>
                                  <td className="py-2.5 px-3 font-medium text-[#0F172A] capitalize">
                                    {p.billType.replace('-', ' ')}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#0F172A]">
                                    ₹{p.amount.toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2.5 px-3 text-[#334155]">{p.paymentMode}</td>
                                  <td className="py-2.5 px-3 font-mono text-[#047857]">{p.transactionId}</td>
                                  <td className="py-2.5 px-3">
                                    <Badge
                                      label={p.status}
                                      tone={
                                        p.status === 'Approved'
                                          ? 'success'
                                          : p.status === 'Rejected'
                                            ? 'error'
                                            : 'warning'
                                      }
                                    />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })(),
          document.body
        )}

      {/* Rent Agreement PDF Viewer Modal */}
      <AgreementPdfModal
        agreement={viewingAgreement}
        propertyName={viewingPropName}
        unitLabel={viewingUnitLabel}
        canReplacePdf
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
          onToast('success', 'Rent agreement PDF updated', `${pdf.name} attached to ${agreementId}.`);
        }}
        onClose={() => setViewingAgreement(null)}
      />
    </div>
  );
}

