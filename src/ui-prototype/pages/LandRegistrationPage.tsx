import React, { useMemo, useState } from 'react';
import { Building2, CheckCircle2, Edit3, Eye, LandPlot, MapPin, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { LandAssetRecord } from '../../mock/types';
import { LandFormInput, useJasujaStore } from '../../state/JasujaStore';
import {
  createLandAsset,
  deleteLandAsset as deleteLandAssetApi,
  getPortfolio,
  updateLandAsset as updateLandAssetApi,
} from '../../services/backendApi';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { InlineFeedback } from '../primitives/InlineFeedback';
import { Input, Select } from '../primitives/Input';

export interface LandRegistrationPageProps {
  onOpenProperty: (propertyId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const EMPTY_LAND_FORM: LandFormInput = {
  name: '',
  location: '',
  surveyOrPlotNumber: '',
  totalAreaSqFt: 20000,
  linkedPropertyId: null,
};

export function LandRegistrationPage({ onOpenProperty, onToast }: LandRegistrationPageProps) {
  const { landAssets, properties, salesEmployees, addSalesEmployee, recordLandSale, hydratePortfolio } = useJasujaStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'undeveloped' | 'linked'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingLand, setEditingLand] = useState<LandAssetRecord | null>(null);
  const [form, setForm] = useState<LandFormInput>(EMPTY_LAND_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [viewingLand, setViewingLand] = useState<LandAssetRecord | null>(null);
  const [sellingLand, setSellingLand] = useState<LandAssetRecord | null>(null);
  const [saleBuyerName, setSaleBuyerName] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saleEmployeeId, setSaleEmployeeId] = useState('');
  const [salesEmpModalOpen, setSalesEmpModalOpen] = useState(false);
  const [salesEmpName, setSalesEmpName] = useState('');
  const [salesEmpEmail, setSalesEmpEmail] = useState('');
  const [salesEmpPhone, setSalesEmpPhone] = useState('');
  const [feedback, setFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  const selectableProperties = useMemo(() => {
    return properties.filter(
      (p) => p.linkedLandId === null || p.linkedLandId === editingLand?.id
    );
  }, [properties, editingLand]);

  const filteredLands = useMemo(() => {
    const q = search.trim().toLowerCase();
    return landAssets.filter((l) => {
      if (statusFilter === 'undeveloped' && l.linkedPropertyId !== null) return false;
      if (statusFilter === 'linked' && l.linkedPropertyId === null) return false;
      if (!q) return true;
      const linkedProp = properties.find((p) => p.id === l.linkedPropertyId);
      return (
        l.id.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.location.toLowerCase().includes(q) ||
        l.surveyOrPlotNumber.toLowerCase().includes(q) ||
        (linkedProp?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [landAssets, statusFilter, search, properties]);

  const totalLandArea = useMemo(
    () => landAssets.reduce((sum, l) => sum + l.totalAreaSqFt, 0),
    [landAssets]
  );
  const undevelopedCount = landAssets.filter((l) => l.linkedPropertyId === null).length;

  const openAdd = () => {
    setEditingLand(null);
    setForm(EMPTY_LAND_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (land: LandAssetRecord) => {
    setEditingLand(land);
    setForm({
      name: land.name,
      location: land.location,
      surveyOrPlotNumber: land.surveyOrPlotNumber,
      totalAreaSqFt: land.totalAreaSqFt,
      linkedPropertyId: land.linkedPropertyId,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    setFeedback({
      tone: 'info',
      message: editingLand ? 'Saving land asset changes…' : 'Registering land asset…',
    });
    try {
      const saved = editingLand
        ? await updateLandAssetApi(editingLand.id, form)
        : await createLandAsset(form);
      hydratePortfolio(await getPortfolio());
      const msg = editingLand
        ? `Saved changes to ${saved.name} (${saved.id}).`
        : `Added land asset ${saved.name} (${saved.id}).`;
      setFeedback({ tone: 'success', message: msg });
      onToast(
        editingLand ? 'Land asset updated' : 'Land asset registered',
        `${saved.id} · ${saved.name} saved under ${BRAND.name}.`,
        'success'
      );
      setFormOpen(false);
      setEditingLand(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to save land asset';
      setFormError(msg);
      setFeedback({ tone: 'error', message: `Save failed: ${msg}` });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLand = async (land: LandAssetRecord) => {
    if (!window.confirm(`Delete land asset "${land.name}" (${land.id})?`)) {
      return;
    }
    setDeletingId(land.id);
    setFeedback({ tone: 'info', message: `Deleting ${land.name}…` });
    try {
      await deleteLandAssetApi(land.id);
      hydratePortfolio(await getPortfolio());
      setFeedback({ tone: 'success', message: `Deleted ${land.name} (${land.id}).` });
      onToast('Land asset deleted', `${land.name} was removed.`, 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to delete land asset';
      setFeedback({ tone: 'error', message: `Delete failed: ${msg}` });
      onToast('Delete failed', msg, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            Land Registration
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Register independent undeveloped land assets and land parcels linked to constructed{' '}
            {BRAND.name} properties without duplicating land records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            leftIcon={<UserPlus className="w-4 h-4" />}
            onClick={() => setSalesEmpModalOpen(true)}
          >
            Add Sale Employee
          </Button>
          <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openAdd}>
            Register Land Asset
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Total Land Assets</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-1">
            {landAssets.length}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            {undevelopedCount} independent undeveloped · {landAssets.length - undevelopedCount} linked
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Total Land Bank Area</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F172A] mt-1">
            {totalLandArea.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">{BRAND.areaUnit} across Pune</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Independent Parcels</p>
          <p className="font-mono-num text-2xl font-semibold text-[#047857] mt-1">
            {undevelopedCount}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">Available to link to future properties</p>
        </Card>
      </div>

      {feedback && (
        <InlineFeedback
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Add / Edit Land Form */}
      {formOpen && (
        <Card padding="lg" className="border-[#A7F3D0]">
          <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {editingLand ? `Edit Land Asset · ${editingLand.id}` : 'Register New Land Asset'}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Land records may remain independent (undeveloped) or link optionally to one registered property.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close land registration form"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input
                label="Land Name / Reference *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Wakad Highway Corner Plot"
                required
              />
              <Input
                label="Survey or Plot Number *"
                value={form.surveyOrPlotNumber}
                onChange={(e) => setForm({ ...form, surveyOrPlotNumber: e.target.value })}
                placeholder="e.g. S.No. 114 / Plot 8"
                required
              />
              <Input
                label={`Total Land Area (${BRAND.areaUnit}) *`}
                type="number"
                min={1}
                step="any"
                value={form.totalAreaSqFt}
                onChange={(e) => setForm({ ...form, totalAreaSqFt: Number(e.target.value) })}
                required
              />
              <div className="md:col-span-2">
                <Input
                  label="Land Location / Address *"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Locality, road, Pune"
                  required
                />
              </div>
              <Select
                label="Linked Property (Optional)"
                value={form.linkedPropertyId ?? ''}
                onChange={(e) => setForm({ ...form, linkedPropertyId: e.target.value || null })}
                options={[
                  { value: '', label: 'Independent / Undeveloped Land' },
                  ...selectableProperties.map((p) => ({
                    value: p.id,
                    label: `${p.id} · ${p.name}`,
                  })),
                ]}
              />
            </div>

            {formError && (
              <div
                className="rounded-[12px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-medium text-[#991B1B]"
                role="alert"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving
                  ? 'Saving…'
                  : editingLand
                  ? 'Save Land Changes'
                  : 'Register Land Asset'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Land ID, name, survey/plot no., or location..."
            aria-label="Search land assets"
            className="min-h-[44px] w-full rounded-[12px] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F1F5F3] rounded-[12px] border border-[#E2E8F0]"
          role="group"
          aria-label="Filter land linkage"
        >
          {[
            { id: 'all', label: 'All Land' },
            { id: 'undeveloped', label: 'Independent / Undeveloped' },
            { id: 'linked', label: 'Linked to Property' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as typeof statusFilter)}
              className={`min-h-[36px] px-3 rounded-[9px] text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === tab.id
                  ? 'bg-white text-[#0F172A] shadow-xs border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card padding="none" className="overflow-hidden">
        {filteredLands.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <LandPlot className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              No matching land assets found
            </h2>
            <p className="text-sm text-[#64748B]">
              Register a new land parcel or clear your active search and filter selections.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                  <th className="py-3 px-4">Land ID</th>
                  <th className="py-3 px-4">Land Name / Reference</th>
                  <th className="py-3 px-4">Survey / Plot No.</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Total Area ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4">Linked Property</th>
                  <th className="py-3 px-4">Sale Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredLands.map((land) => {
                  const linkedProp = land.linkedPropertyId
                    ? properties.find((p) => p.id === land.linkedPropertyId)
                    : null;
                  return (
                    <tr key={land.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                        {land.id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F172A]">{land.name}</td>
                      <td className="py-3 px-4 font-mono-num text-xs text-[#334155]">
                        {land.surveyOrPlotNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                          <span>{land.location}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-medium text-[#0F172A]">
                        {land.totalAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {linkedProp ? (
                          <button
                            type="button"
                            onClick={() => onOpenProperty(linkedProp.id)}
                            className="inline-flex items-center gap-1.5 font-medium text-[#047857] hover:underline cursor-pointer"
                          >
                            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {linkedProp.name} ({linkedProp.id})
                            </span>
                          </button>
                        ) : (
                          <span className="text-[#64748B]">Independent / Undeveloped</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {land.saleStatus === 'Sold' ? (
                          <div className="space-y-0.5">
                            <Badge label="Sold" tone="success" icon="verified" />
                            {land.buyerName && (
                              <p className="text-[11px] text-[#475569]">Buyer: {land.buyerName}</p>
                            )}
                          </div>
                        ) : (
                          <Badge label="Available" tone="neutral" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => setViewingLand(land)}
                          >
                            Preview
                          </Button>
                          {land.saleStatus !== 'Sold' && (
                            <Button
                              variant="primary"
                              size="sm"
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              onClick={() => {
                                setSellingLand(land);
                                setSaleBuyerName('');
                                setSalePrice('');
                                setSaleDate(new Date().toISOString().slice(0, 10));
                                setSaleEmployeeId(salesEmployees[0]?.id ?? '');
                              }}
                            >
                              Mark Sold
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                            onClick={() => openEdit(land)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Trash2 className="w-3.5 h-3.5 text-[#DC2626]" />}
                            onClick={() => void handleDeleteLand(land)}
                            disabled={deletingId === land.id}
                            className="text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            {deletingId === land.id ? 'Deleting…' : 'Delete'}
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

      {/* Add Sale Employee Modal */}
      {salesEmpModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <Card padding="lg" className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Add Sale Employee</h2>
              <button type="button" onClick={() => setSalesEmpModalOpen(false)} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await addSalesEmployee({ name: salesEmpName, email: salesEmpEmail, contactNumber: salesEmpPhone });
                setFeedback({ tone: 'success', message: `Added Sale Employee ${salesEmpName}.` });
                onToast('Sale Employee added', `${salesEmpName} can now be mapped to land sales.`, 'success');
                setSalesEmpName('');
                setSalesEmpEmail('');
                setSalesEmpPhone('');
                setSalesEmpModalOpen(false);
              }}
              className="space-y-3"
            >
              <Input label="Employee Name *" value={salesEmpName} onChange={(e) => setSalesEmpName(e.target.value)} required />
              <Input label="Email *" type="email" value={salesEmpEmail} onChange={(e) => setSalesEmpEmail(e.target.value)} required />
              <Input label="Contact Number *" type="tel" value={salesEmpPhone} onChange={(e) => setSalesEmpPhone(e.target.value)} required />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setSalesEmpModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Save Employee</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Record Land Sale Modal */}
      {sellingLand && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <Card padding="lg" className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A]">Record Land Sale · {sellingLand.name}</h2>
                <p className="text-xs text-[#64748B]">Marks land as Sold and automatically adds sale to Income Ledger.</p>
              </div>
              <button type="button" onClick={() => setSellingLand(null)} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await recordLandSale({
                  landId: sellingLand.id,
                  salesEmployeeId: saleEmployeeId || null,
                  buyerName: saleBuyerName,
                  salePrice: Number(salePrice),
                  saleDate,
                });
                setFeedback({ tone: 'success', message: `${sellingLand.name} marked Sold and recorded in Income Ledger.` });
                onToast('Land sale recorded', `${sellingLand.name} marked Sold.`, 'success');
                setSellingLand(null);
              }}
              className="space-y-3"
            >
              <Select
                label="Sold By (Sale Employee)"
                value={saleEmployeeId}
                onChange={(e) => setSaleEmployeeId(e.target.value)}
                options={[
                  { value: '', label: 'Direct / Builder Sale' },
                  ...salesEmployees.map((emp) => ({ value: emp.id, label: `${emp.name} (${emp.email})` })),
                ]}
              />
              <Input label="Buyer Name *" value={saleBuyerName} onChange={(e) => setSaleBuyerName(e.target.value)} required />
              <Input label="Sale Price (INR) *" type="number" min={1} value={salePrice} onChange={(e) => setSalePrice(e.target.value)} required />
              <Input label="Sale Date *" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} required />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={() => setSellingLand(null)}>Cancel</Button>
                <Button type="submit" variant="primary">Confirm Sale</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Land Details Preview Modal */}
      {viewingLand && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <Card padding="lg" className="w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">{viewingLand.name}</h2>
                <p className="text-xs text-[#64748B] font-mono">{viewingLand.surveyOrPlotNumber}</p>
              </div>
              <button type="button" onClick={() => setViewingLand(null)} className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <dt className="text-[#64748B]">Location</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">{viewingLand.location}</dd>
              </div>
              <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <dt className="text-[#64748B]">Total Area</dt>
                <dd className="font-mono font-semibold text-[#0F172A] mt-0.5">{viewingLand.totalAreaSqFt.toLocaleString('en-IN')} {BRAND.areaUnit}</dd>
              </div>
              <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <dt className="text-[#64748B]">Sale Status</dt>
                <dd className="mt-1">
                  <Badge label={viewingLand.saleStatus === 'Sold' ? 'Sold' : 'Available'} tone={viewingLand.saleStatus === 'Sold' ? 'success' : 'neutral'} />
                </dd>
              </div>
              <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <dt className="text-[#64748B]">Sold By</dt>
                <dd className="font-medium text-[#0F172A] mt-0.5">
                  {viewingLand.assignedSalesEmployeeId
                    ? salesEmployees.find((e) => e.id === viewingLand.assignedSalesEmployeeId)?.name ?? 'Sale Employee'
                    : viewingLand.saleStatus === 'Sold'
                      ? 'Direct / Builder'
                      : '—'}
                </dd>
              </div>
              {viewingLand.saleStatus === 'Sold' && (
                <>
                  <div className="rounded-[10px] bg-[#ECFDF5] border border-[#A7F3D0] p-3">
                    <dt className="text-[#065F46]">Buyer Name</dt>
                    <dd className="font-semibold text-[#0F172A] mt-0.5">{viewingLand.buyerName || '—'}</dd>
                  </div>
                  <div className="rounded-[10px] bg-[#ECFDF5] border border-[#A7F3D0] p-3">
                    <dt className="text-[#065F46]">Sale Price &amp; Date</dt>
                    <dd className="font-mono font-semibold text-[#0F172A] mt-0.5">
                      {viewingLand.salePrice ? `₹${viewingLand.salePrice.toLocaleString('en-IN')}` : '—'} · {viewingLand.saleDate || ''}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </Card>
        </div>
      )}
    </div>
  );
}

