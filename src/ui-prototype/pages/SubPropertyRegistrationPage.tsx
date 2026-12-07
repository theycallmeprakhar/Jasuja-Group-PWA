import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  Home,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatShortId } from '../../i18n';
import { SubPropertyRecord, SubPropertyType } from '../../mock/types';
import { SubPropertyFormInput, useJasujaStore } from '../../state/JasujaStore';
import {
  createServiceRecord,
  createUnit,
  deleteUnit as deleteUnitApi,
  getPortfolio,
  updateServiceRecord,
  updateUnit as updateUnitApi,
} from '../../services/backendApi';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { InlineFeedback } from '../primitives/InlineFeedback';
import { Input, Select } from '../primitives/Input';

export interface SubPropertyFormModalProps {
  unitType: SubPropertyType;
  editingUnit: SubPropertyRecord | null;
  lockedPropertyId?: string;
  lockedFloorId?: string;
  onClose: () => void;
  onSaved: (unit: SubPropertyRecord, isEdit: boolean) => void;
}

/**
 * Shared Flat & Shop Registration Form reused by:
 * 1. Flat Registration Page
 * 2. Shop Registration Page
 * 3. Floor Detail Page (contextual registration)
 * All paths write into the exact same centralized store and validation engine.
 */
export function SubPropertyFormPanel({
  unitType,
  editingUnit,
  lockedPropertyId,
  lockedFloorId,
  onClose,
  onSaved,
}: SubPropertyFormModalProps) {
  const { properties, floors, parkingSlots, hydratePortfolio } = useJasujaStore();

  const initialPropertyId =
    editingUnit?.propertyId ?? lockedPropertyId ?? properties[0]?.id ?? '';

  const floorsForInitialProp = floors
    .filter((f) => f.propertyId === initialPropertyId)
    .sort((a, b) => a.floorNumber - b.floorNumber);

  const initialFloorId =
    editingUnit?.floorId ?? lockedFloorId ?? floorsForInitialProp[0]?.id ?? '';

  const [form, setForm] = useState<SubPropertyFormInput>({
    type: unitType,
    unitNumber: editingUnit?.unitNumber ?? '',
    propertyId: initialPropertyId,
    floorId: initialFloorId,
    carpetAreaSqFt: editingUnit?.carpetAreaSqFt ?? (unitType === 'flat' ? 1050 : 650),
    builtUpAreaSqFt: editingUnit?.builtUpAreaSqFt ?? (unitType === 'flat' ? 1280 : 790),
    balconyAvailable: editingUnit ? editingUnit.balconyAvailable : unitType === 'flat',
    balconyAreaSqFt: editingUnit?.balconyAreaSqFt ?? (unitType === 'flat' ? 110 : 0),
    parkingAvailable: editingUnit?.parkingAvailable ?? false,
    parkingSlotId: editingUnit?.parkingSlotId ?? null,
    occupancyStatus: editingUnit?.occupancyStatus ?? 'vacant',
  });
  const [newParkingCode, setNewParkingCode] = useState('');
  const [newParkingZone, setNewParkingZone] = useState<'Basement' | 'Stilt' | 'Open'>('Stilt');
  const [newParkingVehicleType, setNewParkingVehicleType] = useState<'4-Wheeler' | '2-Wheeler' | 'EV Bay'>('4-Wheeler');
  const [creatingNewParking, setCreatingNewParking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const availableFloors = useMemo(
    () =>
      floors
        .filter((f) => f.propertyId === form.propertyId)
        .sort((a, b) => a.floorNumber - b.floorNumber),
    [floors, form.propertyId]
  );

  // Ensure floorId stays synchronized whenever property changes
  useEffect(() => {
    if (lockedFloorId) return;
    if (!availableFloors.some((f) => f.id === form.floorId)) {
      setForm((prev) => ({
        ...prev,
        floorId: availableFloors[0]?.id ?? '',
      }));
    }
  }, [availableFloors, form.floorId, lockedFloorId]);

  const selectableParkingSlots = useMemo(() => {
    return parkingSlots.filter(
      (s) =>
        s.propertyId === form.propertyId &&
        (s.allocatedSubPropertyId === null || s.allocatedSubPropertyId === editingUnit?.id)
    );
  }, [parkingSlots, form.propertyId, editingUnit]);

  // Clear parkingSlotId if property changes and slot doesn't belong to new property
  useEffect(() => {
    if (
      form.parkingSlotId &&
      !selectableParkingSlots.some((s) => s.id === form.parkingSlotId)
    ) {
      setForm((prev) => ({ ...prev, parkingSlotId: null }));
    }
  }, [selectableParkingSlots, form.parkingSlotId]);

  const labelSingular = unitType === 'flat' ? 'Flat' : 'Shop';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: SubPropertyFormInput = {
      ...form,
      type: unitType,
      balconyAvailable: unitType === 'flat' ? form.balconyAvailable : false,
      balconyAreaSqFt:
        unitType === 'flat' && form.balconyAvailable ? Number(form.balconyAreaSqFt) : 0,
      parkingSlotId: form.parkingAvailable ? form.parkingSlotId : null,
    };

    setError(null);
    setSaving(true);
    const trimmedNewCode = newParkingCode.trim().toUpperCase();
    const shouldCreateParkingSlot =
      payload.parkingAvailable && !payload.parkingSlotId;

    if (shouldCreateParkingSlot) {
      if (!trimmedNewCode) {
        setSaving(false);
        setError('Enter a parking slot code (or select an existing parking slot) when Parking Available is checked.');
        return;
      }
      const dupSlot = parkingSlots.some(
        (s) => s.propertyId === payload.propertyId && s.slotCode.toUpperCase() === trimmedNewCode
      );
      if (dupSlot) {
        setSaving(false);
        setError(`Parking slot "${trimmedNewCode}" already exists for this property.`);
        return;
      }
    }

    try {
      const apiPayload = {
        propertyId: payload.propertyId, floorId: payload.floorId, unitType: payload.type,
        unitNumber: payload.unitNumber, carpetAreaSqFt: Number(payload.carpetAreaSqFt),
        builtUpAreaSqFt: Number(payload.builtUpAreaSqFt), balconyAreaSqFt: Number(payload.balconyAreaSqFt),
        occupancyStatus: payload.occupancyStatus,
      };
      const saved = editingUnit
        ? await updateUnitApi(editingUnit.id, apiPayload)
        : await createUnit(apiPayload);

      const previousSlotId = editingUnit?.parkingSlotId ?? null;
      const nextSlotId = payload.parkingAvailable ? payload.parkingSlotId : null;

      if (previousSlotId && previousSlotId !== nextSlotId) {
        const previousSlot = parkingSlots.find((s) => s.id === previousSlotId);
        if (previousSlot) {
          await updateServiceRecord(previousSlot.id, {
            propertyId: previousSlot.propertyId,
            unitId: null,
            module: 'parking',
            status: 'available',
            title: previousSlot.slotCode,
            effectiveAt: new Date().toISOString(),
            data: { record: { ...previousSlot, allocatedSubPropertyId: null } },
          });
        }
      }

      if (payload.parkingAvailable) {
        if (nextSlotId && nextSlotId !== previousSlotId) {
          const targetSlot = parkingSlots.find((s) => s.id === nextSlotId);
          if (targetSlot) {
            await updateServiceRecord(targetSlot.id, {
              propertyId: targetSlot.propertyId,
              unitId: saved.id,
              module: 'parking',
              status: 'allocated',
              title: targetSlot.slotCode,
              effectiveAt: new Date().toISOString(),
              data: { record: { ...targetSlot, allocatedSubPropertyId: saved.id } },
            });
          }
        } else if (!nextSlotId && trimmedNewCode) {
          await createServiceRecord({
            propertyId: payload.propertyId,
            unitId: saved.id,
            module: 'parking',
            status: 'allocated',
            title: trimmedNewCode,
            effectiveAt: new Date().toISOString(),
            data: {
              record: {
                propertyId: payload.propertyId,
                slotCode: trimmedNewCode,
                zone: newParkingZone,
                vehicleType: newParkingVehicleType,
                areaSqFt: 120,
                allocatedSubPropertyId: saved.id,
              },
            },
          });
        }
      }

      hydratePortfolio(await getPortfolio());
      onSaved({ ...payload, id: saved.id }, Boolean(editingUnit));
    } catch (error) {
      setError(error instanceof Error ? error.message : `Unable to save ${labelSingular.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card padding="lg" className="border-[#A7F3D0]">
      <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8F0]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            {editingUnit
              ? `Edit ${labelSingular} · ${formatShortId(unitType === 'flat' ? 'FLAT' : 'SHOP', editingUnit.id)}`
              : `Register New ${labelSingular}`}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Carpet area cannot exceed built-up area. Duplicate {labelSingular.toLowerCase()} numbers
            on the same floor are prevented automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${labelSingular.toLowerCase()} registration form`}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#0F172A] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Select
            label="Parent Property *"
            value={form.propertyId}
            disabled={Boolean(lockedPropertyId)}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                propertyId: e.target.value,
                parkingSlotId: null,
              }))
            }
            options={
              properties.length === 0
                ? [{ value: '', label: 'No properties registered' }]
                : properties.map((p) => ({
                    value: p.id,
                    label: `${formatShortId('PROP', p.id)} · ${p.name}`,
                  }))
            }
          />

          <Select
            label="Parent Floor *"
            value={form.floorId}
            disabled={Boolean(lockedFloorId) || availableFloors.length === 0}
            onChange={(e) => setForm((prev) => ({ ...prev, floorId: e.target.value }))}
            options={
              availableFloors.length === 0
                ? [{ value: '', label: 'No floors registered for this property' }]
                : availableFloors.map((f) => ({
                    value: f.id,
                    label: `${f.floorName} (${formatShortId('FLR', f.id)})`,
                  }))
            }
          />

          <Input
            label={`${labelSingular} Number *`}
            value={form.unitNumber}
            onChange={(e) => setForm((prev) => ({ ...prev, unitNumber: e.target.value }))}
            placeholder={unitType === 'flat' ? 'e.g. 204' : 'e.g. G-04'}
            required
          />

          <Input
            label={`Carpet Area (${BRAND.areaUnit}) *`}
            type="number"
            min={1}
            step="any"
            value={form.carpetAreaSqFt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, carpetAreaSqFt: Number(e.target.value) }))
            }
            required
          />

          <Input
            label={`Built-up Area (${BRAND.areaUnit}) *`}
            type="number"
            min={1}
            step="any"
            value={form.builtUpAreaSqFt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, builtUpAreaSqFt: Number(e.target.value) }))
            }
            hint="Must be greater than or equal to carpet area"
            required
          />

          <Select
            label="Occupancy Status"
            value={form.occupancyStatus}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                occupancyStatus: e.target.value as 'occupied' | 'vacant',
              }))
            }
            options={[
              { value: 'vacant', label: 'Vacant' },
              { value: 'occupied', label: 'Occupied' },
            ]}
          />

          {unitType === 'flat' && (
            <>
              <div className="flex flex-col justify-end">
                <label className="min-h-[44px] rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center gap-2.5 text-sm font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.balconyAvailable}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        balconyAvailable: e.target.checked,
                        balconyAreaSqFt: e.target.checked ? prev.balconyAreaSqFt || 100 : 0,
                      }))
                    }
                    className="w-4 h-4 accent-[#047857]"
                  />
                  <span>Balcony Available</span>
                </label>
              </div>

              {form.balconyAvailable && (
                <Input
                  label={`Balcony Area (${BRAND.areaUnit}) *`}
                  type="number"
                  min={1}
                  step="any"
                  value={form.balconyAreaSqFt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, balconyAreaSqFt: Number(e.target.value) }))
                  }
                  required
                />
              )}
            </>
          )}

          <div className="flex flex-col justify-end">
            <label className="min-h-[44px] rounded-[12px] border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 flex items-center gap-2.5 text-sm font-medium text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.parkingAvailable}
                onChange={(e) => {
                  const checked = e.target.checked;
                  const defaultSlotId = checked ? selectableParkingSlots[0]?.id ?? null : null;
                  setCreatingNewParking(checked && selectableParkingSlots.length === 0);
                  setForm((prev) => ({
                    ...prev,
                    parkingAvailable: checked,
                    parkingSlotId: defaultSlotId,
                  }));
                }}
                className="w-4 h-4 accent-[#047857]"
              />
              <span>Parking Available</span>
            </label>
          </div>

          {form.parkingAvailable && selectableParkingSlots.length > 0 && (
            <Select
              label="Parking Allocation *"
              value={creatingNewParking ? '__new__' : (form.parkingSlotId ?? '')}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  setCreatingNewParking(true);
                  setForm((prev) => ({ ...prev, parkingSlotId: null }));
                } else {
                  setCreatingNewParking(false);
                  setForm((prev) => ({ ...prev, parkingSlotId: e.target.value || null }));
                }
              }}
              options={[
                { value: '', label: 'Select a parking slot...' },
                ...selectableParkingSlots.map((s) => ({
                  value: s.id,
                  label: `${s.slotCode} · ${s.zone} (${s.vehicleType})`,
                })),
                { value: '__new__', label: '+ Create & allocate a new parking bay...' },
              ]}
            />
          )}

          {form.parkingAvailable && (selectableParkingSlots.length === 0 || creatingNewParking) && (
            <>
              <Input
                label="New Parking Slot Code *"
                value={newParkingCode}
                onChange={(e) => setNewParkingCode(e.target.value)}
                placeholder={form.unitNumber ? `e.g. P-${form.unitNumber}` : 'e.g. P-102'}
                required
              />
              <Select
                label="Vehicle Type"
                value={newParkingVehicleType}
                onChange={(e) =>
                  setNewParkingVehicleType(e.target.value as '4-Wheeler' | '2-Wheeler' | 'EV Bay')
                }
                options={[
                  { value: '4-Wheeler', label: '4-Wheeler' },
                  { value: '2-Wheeler', label: '2-Wheeler' },
                  { value: 'EV Bay', label: 'EV Bay' },
                ]}
              />
              <Select
                label="Parking Zone"
                value={newParkingZone}
                onChange={(e) =>
                  setNewParkingZone(e.target.value as 'Basement' | 'Stilt' | 'Open')
                }
                options={[
                  { value: 'Stilt', label: 'Stilt' },
                  { value: 'Basement', label: 'Basement' },
                  { value: 'Open', label: 'Open' },
                ]}
              />
            </>
          )}
        </div>

        {saving && (
          <InlineFeedback
            tone="info"
            message={editingUnit ? `Saving ${labelSingular.toLowerCase()} changes…` : `Registering ${labelSingular.toLowerCase()}…`}
          />
        )}

        {error && (
          <InlineFeedback
            tone="error"
            message={`Save failed: ${error}`}
            onDismiss={() => setError(null)}
          />
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={availableFloors.length === 0 || saving}>
            {saving
              ? 'Saving…'
              : editingUnit
              ? `Save ${labelSingular} Changes`
              : `Register ${labelSingular}`}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export interface SubPropertyRegistrationPageProps {
  unitType: SubPropertyType;
  onOpenProperty: (propertyId: string) => void;
  onOpenFloor: (propertyId: string, floorId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function SubPropertyRegistrationPage({
  unitType,
  onOpenProperty,
  onOpenFloor,
  onToast,
}: SubPropertyRegistrationPageProps) {
  const { properties, floors, subProperties, parkingSlots, hydratePortfolio } = useJasujaStore();

  const [search, setSearch] = useState('');
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [floorFilter, setFloorFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);
  const [editingUnit, setEditingUnit] = useState<SubPropertyRecord | null>(null);

  const labelSingular = unitType === 'flat' ? 'Flat' : 'Shop';
  const labelPlural = unitType === 'flat' ? 'Flats' : 'Shops';

  const unitsOfType = useMemo(
    () => subProperties.filter((u) => u.type === unitType),
    [subProperties, unitType]
  );

  const floorsForFilter = useMemo(() => {
    if (propertyFilter === 'all') return [];
    return floors
      .filter((f) => f.propertyId === propertyFilter)
      .sort((a, b) => a.floorNumber - b.floorNumber);
  }, [floors, propertyFilter]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unitsOfType.filter((u) => {
      if (propertyFilter !== 'all' && u.propertyId !== propertyFilter) return false;
      if (floorFilter !== 'all' && u.floorId !== floorFilter) return false;
      if (!q) return true;
      const prop = properties.find((p) => p.id === u.propertyId);
      const fl = floors.find((f) => f.id === u.floorId);
      return (
        u.id.toLowerCase().includes(q) ||
        u.unitNumber.toLowerCase().includes(q) ||
        (prop?.name.toLowerCase().includes(q) ?? false) ||
        (fl?.floorName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [unitsOfType, propertyFilter, floorFilter, search, properties, floors]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            {labelSingular} Registration
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Register and manage {labelPlural.toLowerCase()} linked to valid properties, floors, and
            allocated parking slots across {BRAND.name}.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => {
            setEditingUnit(null);
            setFormOpen(true);
          }}
        >
          Register {labelSingular}
        </Button>
      </div>

      {feedback && (
        <InlineFeedback
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {formOpen && (
        <SubPropertyFormPanel
          unitType={unitType}
          editingUnit={editingUnit}
          onClose={() => {
            setFormOpen(false);
            setEditingUnit(null);
          }}
          onSaved={(unit, isEdit) => {
            const msg = isEdit
              ? `Saved changes to ${labelSingular} ${unit.unitNumber}.`
              : `Registered ${labelSingular} ${unit.unitNumber}.`;
            setFeedback({ tone: 'success', message: msg });
            onToast(
              isEdit ? `${labelSingular} updated` : `${labelSingular} registered`,
              `${unit.id} · ${labelSingular} ${unit.unitNumber} saved in centralized registry.`,
              'success'
            );
            setFormOpen(false);
            setEditingUnit(null);
          }}
        />
      )}

      {/* Search & Hierarchy Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${labelPlural.toLowerCase()} by ID, number, property, or floor...`}
            aria-label={`Search ${labelPlural.toLowerCase()}`}
            className="min-h-[44px] w-full rounded-[12px] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
          />
        </div>

        <div className="md:col-span-4">
          <select
            aria-label="Filter by property"
            value={propertyFilter}
            onChange={(e) => {
              setPropertyFilter(e.target.value);
              setFloorFilter('all');
            }}
            className="min-h-[44px] w-full rounded-[12px] bg-white px-3.5 py-2 text-sm text-[#0F172A] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none"
          >
            <option value="all">All Properties ({unitsOfType.length})</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.id})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Filter by floor"
            value={floorFilter}
            disabled={propertyFilter === 'all'}
            onChange={(e) => setFloorFilter(e.target.value)}
            className="min-h-[44px] w-full rounded-[12px] bg-white px-3.5 py-2 text-sm text-[#0F172A] border border-[#CBD5E1] focus:border-[#047857] focus:outline-none disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
          >
            <option value="all">All Floors</option>
            {floorsForFilter.map((f) => (
              <option key={f.id} value={f.id}>
                {f.floorName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <Card padding="none" className="overflow-hidden">
        {filteredUnits.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            {unitType === 'flat' ? (
              <Home className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
            ) : (
              <Store className="w-8 h-8 text-[#94A3B8] mx-auto" aria-hidden="true" />
            )}
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              No {labelPlural.toLowerCase()} match your current filter
            </h2>
            <p className="text-sm text-[#64748B]">
              Register a new {labelSingular.toLowerCase()} or adjust the property and floor filters
              above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                  <th className="py-3 px-4">{labelSingular} ID</th>
                  <th className="py-3 px-4">{labelSingular} No.</th>
                  <th className="py-3 px-4">Property</th>
                  <th className="py-3 px-4">Floor</th>
                  <th className="py-3 px-4 text-right">Carpet ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4 text-right">Built-up ({BRAND.areaUnit})</th>
                  {unitType === 'flat' && (
                    <th className="py-3 px-4 text-right">Balcony ({BRAND.areaUnit})</th>
                  )}
                  <th className="py-3 px-4">Parking Allocation</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredUnits.map((u) => {
                  const prop = properties.find((p) => p.id === u.propertyId);
                  const fl = floors.find((f) => f.id === u.floorId);
                  const slot = u.parkingSlotId
                    ? parkingSlots.find((s) => s.id === u.parkingSlotId)
                    : null;
                  return (
                    <tr key={u.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                        {u.id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F172A]">
                        {labelSingular} {u.unitNumber}
                      </td>
                      <td className="py-3 px-4">
                        {prop ? (
                          <button
                            type="button"
                            onClick={() => onOpenProperty(prop.id)}
                            className="inline-flex items-center gap-1.5 text-[#0F172A] hover:text-[#047857] hover:underline cursor-pointer"
                          >
                            <Building2 className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                            <span>{prop.name}</span>
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {fl && prop ? (
                          <button
                            type="button"
                            onClick={() => onOpenFloor(prop.id, fl.id)}
                            className="text-[#334155] hover:text-[#047857] hover:underline cursor-pointer"
                          >
                            {fl.floorName}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">
                        {u.carpetAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">
                        {u.builtUpAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      {unitType === 'flat' && (
                        <td className="py-3 px-4 text-right font-mono-num text-[#475569]">
                          {u.balconyAvailable
                            ? u.balconyAreaSqFt.toLocaleString('en-IN')
                            : 'None'}
                        </td>
                      )}
                      <td className="py-3 px-4 text-xs text-[#334155]">
                        {u.parkingAvailable && slot ? (
                          <span className="font-mono-num font-medium text-[#0F172A]">
                            {slot.slotCode}{' '}
                            <span className="font-sans font-normal text-[#64748B]">
                              ({slot.zone})
                            </span>
                          </span>
                        ) : (
                          <span className="text-[#64748B]">Not allocated</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setEditingUnit(u);
                              setFormOpen(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Trash2 className="w-3.5 h-3.5 text-[#DC2626]" />}
                            onClick={async () => {
                              if (!window.confirm(`Delete ${labelSingular.toLowerCase()} "${u.unitNumber}"?`)) {
                                return;
                              }
                              setDeletingId(u.id);
                              setFeedback({ tone: 'info', message: `Deleting ${labelSingular.toLowerCase()} ${u.unitNumber}…` });
                              try {
                                await deleteUnitApi(u.id);
                                hydratePortfolio(await getPortfolio());
                                setFeedback({ tone: 'success', message: `Deleted ${labelSingular} ${u.unitNumber}.` });
                                onToast(`${labelSingular} deleted`, `${u.unitNumber} was removed.`, 'info');
                              } catch (error) {
                                const msg = error instanceof Error ? error.message : `Unable to delete ${labelSingular.toLowerCase()}`;
                                setFeedback({ tone: 'error', message: `Delete failed: ${msg}` });
                                onToast('Delete failed', msg, 'error');
                              } finally {
                                setDeletingId(null);
                              }
                            }}
                            disabled={deletingId === u.id}
                            className="text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            {deletingId === u.id ? 'Deleting…' : 'Delete'}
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
    </div>
  );
}

