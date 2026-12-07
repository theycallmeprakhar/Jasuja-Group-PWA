import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Edit3,
  Eye,
  Layers,
  MapPin,
  Plus,
  Search,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatShortId } from '../../i18n';
import { resolvePropertyImageSrc } from '../../config/media';
import { PropertyRecord, PropertyType, Role } from '../../mock/types';
import { PropertyFormInput, useJasujaStore } from '../../state/JasujaStore';
import { createProperty, refreshPortfolio, updateProperty as updatePropertyApi, uploadPropertyImage } from '../../services/backendApi';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { Input, Select } from '../primitives/Input';
import { PropertyImage } from '../primitives/PropertyImage';

export interface PropertiesPageProps {
  role: Role;
  visiblePropertyIds: string[];
  onOpenProperty: (propertyId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const TYPE_LABELS: Record<PropertyType, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  'mixed-use': 'Mixed-Use',
};

const EMPTY_FORM: PropertyFormInput = {
  name: '',
  type: 'residential',
  address: '',
  linkedLandId: null,
  landSizeSqFt: 12000,
  totalSizeSqFt: 28000,
  numberOfFloors: 4,
  twoWheelerParkingSpaces: 0,
  fourWheelerParkingSpaces: 0,
  assignedManagerId: null,
  imageKey: null,
};

export function PropertiesPage({
  role,
  visiblePropertyIds,
  onOpenProperty,
  onToast,
}: PropertiesPageProps) {
  const {
    properties,
    landAssets,
    propertyManagers,
    getAssignedManagerForProperty,
    getPropertyCounts,
    hydratePortfolio,
  } = useJasujaStore();

  const isBuilder = role === 'builder';
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | PropertyType>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyRecord | null>(null);
  const [form, setForm] = useState<PropertyFormInput>(EMPTY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const visibleSet = useMemo(() => new Set(visiblePropertyIds), [visiblePropertyIds]);

  const scopedProperties = useMemo(
    () => properties.filter((p) => visibleSet.has(p.id)),
    [properties, visibleSet]
  );

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedProperties.filter((p) => {
      const matchesType = typeFilter === 'all' || p.type === typeFilter;
      if (!matchesType) return false;
      if (!q) return true;
      const mgr = getAssignedManagerForProperty(p.id);
      return (
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        (mgr?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedProperties, search, typeFilter, getAssignedManagerForProperty]);

  const selectableLands = useMemo(() => {
    return landAssets.filter(
      (l) => l.linkedPropertyId === null || l.linkedPropertyId === editingProperty?.id
    );
  }, [landAssets, editingProperty]);

  const openAddForm = () => {
    setEditingProperty(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (prop: PropertyRecord) => {
    const assignedMgr = getAssignedManagerForProperty(prop.id);
    setEditingProperty(prop);
    setForm({
      name: prop.name,
      type: prop.type,
      address: prop.address,
      linkedLandId: prop.linkedLandId,
      landSizeSqFt: prop.landSizeSqFt,
      totalSizeSqFt: prop.totalSizeSqFt,
      numberOfFloors: prop.numberOfFloors,
      twoWheelerParkingSpaces: prop.twoWheelerParkingSpaces,
      fourWheelerParkingSpaces: prop.fourWheelerParkingSpaces,
      assignedManagerId: assignedMgr?.id ?? null,
      style: prop.style,
      imageKey: prop.imageKey || null,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleLinkedLandChange = (landId: string) => {
    const nextLandId = landId || null;
    const land = landAssets.find((l) => l.id === nextLandId);
    setForm((prev) => ({
      ...prev,
      linkedLandId: nextLandId,
      landSizeSqFt: land ? land.totalAreaSqFt : prev.landSizeSqFt,
    }));
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    setUploadingImage(true);
    try {
      const imageKey = await uploadPropertyImage(file);
      setForm((prev) => ({ ...prev, imageKey }));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to upload building image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const payload = {
        name: form.name, propertyType: form.type, address: form.address,
        landSizeSqFt: Number(form.landSizeSqFt), totalSizeSqFt: Number(form.totalSizeSqFt),
        twoWheelerParkingSpaces: Number(form.twoWheelerParkingSpaces),
        fourWheelerParkingSpaces: Number(form.fourWheelerParkingSpaces),
        style: form.style ?? 'slab' as const,
        imageKey: form.imageKey ?? null,
      };
      const saved = editingProperty
        ? await updatePropertyApi(editingProperty.id, payload)
        : await createProperty(payload);
      refreshPortfolio(hydratePortfolio);
      onToast(editingProperty ? 'Property updated' : 'Property registered', `${saved.id} · ${saved.name} saved under ${BRAND.name}.`, 'success');
      setFormOpen(false);
      setEditingProperty(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save property');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            {isBuilder ? 'Properties' : 'Assigned Properties'}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            {isBuilder
              ? `Register and manage residential, commercial, and mixed-use properties under ${BRAND.name}.`
              : 'Properties currently assigned to your operational scope. Select a property to inspect floors, units, parking, and services.'}
          </p>
        </div>
        {isBuilder && (
          <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openAddForm}>
            Register Property
          </Button>
        )}
      </div>

      {/* Add / Edit Property Form Panel (Builder Only) */}
      {isBuilder && formOpen && (
        <Card padding="lg" className="border-[#A7F3D0]">
          <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {editingProperty
                  ? `Edit Property · ${formatShortId('PROP', editingProperty.id)}`
                  : 'Register New Property'}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                {editingProperty
                  ? 'Update master property attributes, land link, or assigned manager.'
                  : 'A unique Property ID is generated automatically upon registration. All area measurements use sq. ft.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close property form"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input
                label="Property Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Jasuja Heights"
                required
              />
              <Select
                label="Property Type *"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as PropertyType })}
                options={[
                  { value: 'residential', label: 'Residential' },
                  { value: 'commercial', label: 'Commercial' },
                  { value: 'mixed-use', label: 'Mixed-Use' },
                ]}
              />
              <Select
                label="Linked Land Record (Optional)"
                value={form.linkedLandId ?? ''}
                onChange={(e) => handleLinkedLandChange(e.target.value)}
                options={[
                  { value: '', label: 'None (Not linked to a land record)' },
                  ...selectableLands.map((l) => ({
                    value: l.id,
                    label: `${formatShortId('LAND', l.id)} · ${l.name} (${l.totalAreaSqFt.toLocaleString('en-IN')} ${BRAND.areaUnit})`,
                  })),
                ]}
              />
              <div className="md:col-span-2 lg:col-span-3">
                <Input
                  label="Property Address *"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Street, locality, Pune, PIN"
                  required
                />
              </div>
              <Input
                label={`Land Size (${BRAND.areaUnit}) *`}
                type="number"
                min={1}
                step="any"
                value={form.landSizeSqFt}
                onChange={(e) => setForm({ ...form, landSizeSqFt: Number(e.target.value) })}
                required
              />
              <Input
                label={`Total Property Size (${BRAND.areaUnit}) *`}
                type="number"
                min={1}
                step="any"
                value={form.totalSizeSqFt}
                onChange={(e) => setForm({ ...form, totalSizeSqFt: Number(e.target.value) })}
                required
              />
              <Input
                label="Number of Floors *"
                type="number"
                min={1}
                step={1}
                value={form.numberOfFloors}
                onChange={(e) => setForm({ ...form, numberOfFloors: Number(e.target.value) })}
                required
              />
              <Input
                label="2-Wheeler Parking Spaces *"
                type="number"
                min={0}
                step={1}
                value={form.twoWheelerParkingSpaces}
                onChange={(e) => setForm({ ...form, twoWheelerParkingSpaces: Number(e.target.value) })}
                required
              />
              <Input
                label="4-Wheeler Parking Spaces *"
                type="number"
                min={0}
                step={1}
                value={form.fourWheelerParkingSpaces}
                onChange={(e) => setForm({ ...form, fourWheelerParkingSpaces: Number(e.target.value) })}
                required
              />
              <Select
                label="Assigned Property Manager"
                value={form.assignedManagerId ?? ''}
                onChange={(e) => setForm({ ...form, assignedManagerId: e.target.value || null })}
                options={[
                  { value: '', label: 'Unassigned' },
                  ...propertyManagers.map((m) => ({
                    value: m.id,
                    label: `${m.name} (${m.id})`,
                  })),
                ]}
              />

              <div className="md:col-span-2 lg:col-span-3 space-y-2">
                <label className="block text-sm font-medium text-[#0F172A]">
                  Building / Office Preview Image (Optional)
                </label>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleImageFileSelect}
                />
                <div className="rounded-[12px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <PropertyImage
                      src={resolvePropertyImageSrc(form.imageKey)}
                      alt={form.name || 'Building preview'}
                      aspectClass="aspect-[16/9]"
                      className="w-32 shrink-0 border border-[#E2E8F0]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#0F172A]">
                        {form.imageKey ? 'Custom building preview ready' : 'No building image uploaded'}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        Upload a JPG, PNG, or WebP photo (max 4 MB) to display on property cards and overview.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Upload className="w-3.5 h-3.5" />}
                      disabled={uploadingImage}
                      onClick={() => imageInputRef.current?.click()}
                    >
                      {uploadingImage ? 'Uploading…' : form.imageKey ? 'Change Image' : 'Upload Image'}
                    </Button>
                    {form.imageKey && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setForm((prev) => ({ ...prev, imageKey: null }))}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>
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
              <Button variant="secondary" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editingProperty ? 'Save Property Changes' : 'Register Property'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Filter Toolbar */}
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
            placeholder="Search by Property ID, name, address, or manager..."
            aria-label="Search properties"
            className="min-h-[44px] w-full rounded-[12px] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F1F5F3] rounded-[12px] border border-[#E2E8F0] overflow-x-auto"
          role="group"
          aria-label="Filter by property type"
        >
          {(['all', 'residential', 'commercial', 'mixed-use'] as const).map((tOpt) => (
            <button
              key={tOpt}
              type="button"
              onClick={() => setTypeFilter(tOpt)}
              className={`min-h-[36px] px-3 rounded-[9px] text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                typeFilter === tOpt
                  ? 'bg-white text-[#0F172A] shadow-xs border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tOpt === 'all' ? 'All Types' : TYPE_LABELS[tOpt]}
            </button>
          ))}
        </div>
      </div>

      {/* Properties Grid */}
      {filteredProperties.length === 0 ? (
        <Card padding="lg" className="text-center space-y-3">
          <Building2 className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            {scopedProperties.length === 0
              ? isBuilder
                ? 'No properties registered yet'
                : 'No properties assigned to your account'
              : 'No matching properties found'}
          </h2>
          <p className="text-sm text-[#64748B] max-w-md mx-auto">
            {scopedProperties.length === 0
              ? isBuilder
                ? 'Register your first property under Jasuja Group to start managing floors, flats, shops, and services.'
                : 'Ask the Builder (Super Admin) to assign one or more properties from Property Manager Management.'
              : 'Try clearing your search query or switching the property type filter.'}
          </p>
          {isBuilder && scopedProperties.length === 0 && (
            <div className="pt-1">
              <Button variant="primary" size="sm" onClick={openAddForm}>
                Register First Property
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProperties.map((prop) => {
            const counts = getPropertyCounts(prop.id);
            const mgr = getAssignedManagerForProperty(prop.id);
            const linkedLand = prop.linkedLandId
              ? landAssets.find((l) => l.id === prop.linkedLandId)
              : null;
            const imageSrc = resolvePropertyImageSrc(prop.imageKey);

            return (
              <Card key={prop.id} padding="none" className="overflow-hidden flex flex-col">
                <div className="relative">
                  <PropertyImage
                    src={imageSrc}
                    alt={prop.name}
                    aspectClass="aspect-[16/9]"
                    className="rounded-none border-0"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                      <span className="font-mono-num font-medium text-[#047857]">{formatShortId('PROP', prop.id)}</span>
                      <span>{TYPE_LABELS[prop.type]}</span>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                        {prop.name}
                      </h2>
                      <p className="text-xs text-[#64748B] mt-1 inline-flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#94A3B8]" aria-hidden="true" />
                        <span>{prop.address}</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
                      <div>
                        <p className="text-[#64748B]">Floors</p>
                        <p className="font-mono-num font-semibold text-[#0F172A] mt-0.5">
                          {counts.floors} / {prop.numberOfFloors}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#64748B]">Flats</p>
                        <p className="font-mono-num font-semibold text-[#0F172A] mt-0.5">
                          {counts.flats}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#64748B]">Shops</p>
                        <p className="font-mono-num font-semibold text-[#0F172A] mt-0.5">
                          {counts.shops}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-[#E2E8F0] text-xs text-[#475569]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#64748B]">Total Area</span>
                        <span className="font-mono-num font-medium text-[#0F172A]">
                          {prop.totalSizeSqFt.toLocaleString('en-IN')} {BRAND.areaUnit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#64748B]">Parking Spaces</span>
                        <span className="font-mono-num font-medium text-[#0F172A]">
                          {prop.twoWheelerParkingSpaces.toLocaleString('en-IN')} 2W · {prop.fourWheelerParkingSpaces.toLocaleString('en-IN')} 4W
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#64748B]">Linked Land</span>
                        <span className="truncate max-w-[175px] font-medium text-[#0F172A]">
                          {linkedLand ? `${formatShortId('LAND', linkedLand.id)} · ${linkedLand.name}` : 'None'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[#64748B]">
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Manager
                        </span>
                        <span className="font-medium text-[#0F172A] truncate max-w-[175px]">
                          {mgr ? mgr.name : 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-[#E2E8F0]">
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => onOpenProperty(prop.id)}
                    >
                      View Property
                    </Button>
                    {isBuilder && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                        onClick={() => openEditForm(prop)}
                      >
                        Edit
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

