import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Car,
  Edit3,
  ExternalLink,
  Eye,
  FileSignature,
  Home,
  IndianRupee,
  Landmark,
  Layers,
  MapPin,
  ParkingSquare,
  Plus,
  Shield,
  Sparkles,
  Store,
  UserCheck,
  X,
  Zap,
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
import { formatShortId } from '../../i18n';
import { parsePropertyImages } from '../../config/media';
import { deriveBuildingScene } from '../../mock/data';
import { FloorRecord, Role, ServiceModuleKey } from '../../mock/types';
import { FloorFormInput, useJasujaStore } from '../../state/JasujaStore';
import { createFloor, refreshPortfolio, updateFloor as updateFloorApi } from '../../services/backendApi';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { Input } from '../primitives/Input';
import { PropertyImage } from '../primitives/PropertyImage';
import { BuildingExplorer3D } from '../three/BuildingExplorer3D';

export interface PropertyDetailPageProps {
  role: Role;
  propertyId: string;
  onBack: () => void;
  onOpenFloor: (propertyId: string, floorId: string) => void;
  onOpenService: (service: ServiceModuleKey, propertyId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

const SERVICE_LINKS: Array<{
  key: ServiceModuleKey;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  { key: 'rent-agreement', label: 'Rent Agreement', desc: 'Flat & shop lease records', icon: <FileSignature className="w-4 h-4 text-[#047857]" /> },
  { key: 'income', label: 'Income', desc: 'Rental & sale income records', icon: <IndianRupee className="w-4 h-4 text-[#047857]" /> },
  { key: 'cleaning', label: 'Cleaning', desc: 'Housekeeping & schedules', icon: <Sparkles className="w-4 h-4 text-[#047857]" /> },
  { key: 'security', label: 'Security', desc: 'Guard posts & shifts', icon: <Shield className="w-4 h-4 text-[#047857]" /> },
  { key: 'parking', label: 'Parking', desc: 'Allocated parking bays', icon: <ParkingSquare className="w-4 h-4 text-[#047857]" /> },
  { key: 'property-tax', label: 'Property Tax', desc: 'Municipal tax records', icon: <Landmark className="w-4 h-4 text-[#047857]" /> },
  { key: 'visitor-parking', label: 'Visitor Parking', desc: 'Short-term visitor logs', icon: <Car className="w-4 h-4 text-[#047857]" /> },
  { key: 'electricity', label: 'Electricity', desc: 'Property & unit meters', icon: <Zap className="w-4 h-4 text-[#047857]" /> },
];

export function PropertyDetailPage({
  role,
  propertyId,
  onBack,
  onOpenFloor,
  onOpenService,
  onToast,
}: PropertyDetailPageProps) {
  const {
    properties,
    landAssets,
    floors,
    subProperties,
    parkingSlots,
    getAssignedManagerForProperty,
    getFloorCounts,
    hydratePortfolio,
  } = useJasujaStore();

  const isBuilder = role === 'builder';
  const property = properties.find((p) => p.id === propertyId) ?? null;

  const [show3D, setShow3D] = useState(false);
  const [selectedUnit3D, setSelectedUnit3D] = useState<string | null>(null);
  const [isolatedFloorOrder, setIsolatedFloorOrder] = useState<number | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isPreviewPaused, setIsPreviewPaused] = useState(false);

  const buildingImages = useMemo(
    () => parsePropertyImages(property?.imageKey),
    [property?.imageKey]
  );

  useEffect(() => {
    if (buildingImages.length <= 1 || isPreviewPaused) return;
    const timer = window.setInterval(() => {
      setSelectedImageIndex((prev) => (prev + 1) % buildingImages.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [buildingImages.length, isPreviewPaused]);
  const activeBuildingImage =
    buildingImages[Math.min(selectedImageIndex, Math.max(0, buildingImages.length - 1))] ?? null;

  const [floorFormOpen, setFloorFormOpen] = useState(false);
  const [editingFloor, setEditingFloor] = useState<FloorRecord | null>(null);
  const [floorForm, setFloorForm] = useState<FloorFormInput>({
    propertyId,
    floorNumber: 1,
    floorName: '',
    floorSizeSqFt: 9500,
  });
  const [floorError, setFloorError] = useState<string | null>(null);

  const propertyFloors = useMemo(
    () =>
      floors
        .filter((f) => f.propertyId === propertyId)
        .sort((a, b) => a.floorNumber - b.floorNumber),
    [floors, propertyId]
  );

  const propertyFlats = useMemo(
    () => subProperties.filter((u) => u.propertyId === propertyId && u.type === 'flat'),
    [subProperties, propertyId]
  );

  const propertyShops = useMemo(
    () => subProperties.filter((u) => u.propertyId === propertyId && u.type === 'shop'),
    [subProperties, propertyId]
  );

  const propertyParking = useMemo(
    () => parkingSlots.filter((s) => s.propertyId === propertyId),
    [parkingSlots, propertyId]
  );

  const scene3D = useMemo(() => {
    if (!property) return null;
    return deriveBuildingScene(property, floors, subProperties);
  }, [property, floors, subProperties]);

  if (!property) {
    return (
      <Card padding="lg" className="text-center space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#0F172A]">Property not found</h2>
        <p className="text-sm text-[#64748B]">
          The requested property record does not exist or is outside your access scope.
        </p>
        <Button variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={onBack}>
          Back to Properties
        </Button>
      </Card>
    );
  }

  const assignedManager = getAssignedManagerForProperty(property.id);
  const linkedLand = property.linkedLandId
    ? landAssets.find((l) => l.id === property.linkedLandId) ?? null
    : null;
  const allocatedCount = propertyParking.filter((s) => s.allocatedSubPropertyId !== null).length;

  const openAddFloor = () => {
    const nextFloorNum =
      propertyFloors.length > 0
        ? Math.max(...propertyFloors.map((f) => f.floorNumber)) + 1
        : 1;
    setEditingFloor(null);
    setFloorForm({
      propertyId: property.id,
      floorNumber: nextFloorNum,
      floorName: nextFloorNum === 0 ? 'Ground Floor' : `Floor ${nextFloorNum}`,
      floorSizeSqFt: Math.round(property.totalSizeSqFt / Math.max(property.numberOfFloors, 1)),
    });
    setFloorError(null);
    setFloorFormOpen(true);
  };

  const openEditFloor = (fl: FloorRecord) => {
    setEditingFloor(fl);
    setFloorForm({
      propertyId: property.id,
      floorNumber: fl.floorNumber,
      floorName: fl.floorName,
      floorSizeSqFt: fl.floorSizeSqFt,
    });
    setFloorError(null);
    setFloorFormOpen(true);
  };

  const handleFloorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFloorError(null);
    try {
      const saved = editingFloor
        ? await updateFloorApi(editingFloor.id, floorForm)
        : await createFloor(floorForm);
      refreshPortfolio(hydratePortfolio);
      onToast(editingFloor ? 'Floor updated' : 'Floor registered', `${saved.id} · ${saved.floorName} saved in ${property.name}.`, 'success');
      setFloorFormOpen(false);
      setEditingFloor(null);
    } catch (error) {
      setFloorError(error instanceof Error ? error.message : 'Unable to save floor');
    }
  };

  const selectedUnitRecord = selectedUnit3D
    ? subProperties.find((u) => u.id === selectedUnit3D) ?? null
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span className="font-mono-num font-semibold text-[#047857]">{formatShortId('PROP', property.id)}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{property.type}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
            {property.name}
          </h1>
          <p className="text-sm text-[#475569] inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            <span>{property.address}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={onBack}>
            Back to Properties
          </Button>
          <Button
            variant={show3D ? 'primary' : 'secondary'}
            leftIcon={<Building2 className="w-4 h-4" />}
            onClick={() => setShow3D((v) => !v)}
          >
            {show3D ? 'Hide 3D Model' : 'Interactive 3D View'}
          </Button>
          {isBuilder && (
            <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={openAddFloor}>
              Add Floor
            </Button>
          )}
        </div>
      </div>

      {/* Overview Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Total Built Up Area</p>
          <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-1">
            {property.landSizeSqFt.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#64748B]">{BRAND.areaUnit}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Total Property Size</p>
          <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-1">
            {property.totalSizeSqFt.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#64748B]">{BRAND.areaUnit}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Registered Floors</p>
          <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-1">
            {propertyFloors.length}
          </p>
          <p className="text-[11px] text-[#64748B]">of {property.numberOfFloors} planned</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Registered Flats</p>
          <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-1">
            {propertyFlats.length}
          </p>
          <p className="text-[11px] text-[#64748B]">Derived from floors</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Registered Shops</p>
          <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-1">
            {propertyShops.length}
          </p>
          <p className="text-[11px] text-[#64748B]">Derived from floors</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Parking Spaces</p>
          <p className="font-mono-num text-lg font-semibold text-[#0F172A] mt-1">
            {(property.twoWheelerParkingSpaces + property.fourWheelerParkingSpaces).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#64748B]">
            {property.twoWheelerParkingSpaces} 2W · {property.fourWheelerParkingSpaces} 4W
          </p>
        </Card>
      </div>

      {/* Dynamic Per-Floor & Tenant / Shop Breakup Chart */}
      {propertyFloors.length > 0 && (
        <Card padding="md" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Floor-Wise Tenant &amp; Shop Breakup
              </h2>
              <p className="text-xs text-[#64748B]">
                Live unit distribution per floor across occupied and vacant flats and shops.
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={propertyFloors.map((fl) => {
                  const floorUnits = subProperties.filter((u) => u.floorId === fl.id);
                  return {
                    name: fl.floorName,
                    'Occupied Flats': floorUnits.filter((u) => u.type === 'flat' && u.occupancyStatus === 'occupied').length,
                    'Vacant Flats': floorUnits.filter((u) => u.type === 'flat' && u.occupancyStatus !== 'occupied').length,
                    'Occupied Shops': floorUnits.filter((u) => u.type === 'shop' && u.occupancyStatus === 'occupied').length,
                    'Vacant Shops': floorUnits.filter((u) => u.type === 'shop' && u.occupancyStatus !== 'occupied').length,
                  };
                })}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Occupied Flats" stackId="a" fill="#047857" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Vacant Flats" stackId="a" fill="#A7F3D0" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Occupied Shops" stackId="b" fill="#0F766E" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Vacant Shops" stackId="b" fill="#99F6E4" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Live 3D Property Visualization (Derived from Centralized Store) */}
      {show3D && scene3D && (
        <Card padding="md" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                3D Building Structure · {property.name}
              </h2>
              <p className="text-xs text-[#64748B]">
                Synchronized live with registered floors, flats, and shops in the centralized store.
              </p>
            </div>
            {selectedUnitRecord && (
              <div className="text-xs text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-[10px] px-3 py-1.5 font-medium">
                Selected: {selectedUnitRecord.type === 'flat' ? 'Flat' : 'Shop'}{' '}
                {selectedUnitRecord.unitNumber} · {selectedUnitRecord.carpetAreaSqFt}{' '}
                {BRAND.areaUnit} carpet
              </div>
            )}
          </div>
          <BuildingExplorer3D
            building={scene3D}
            selectedUnitId={selectedUnit3D}
            isolatedFloorOrder={isolatedFloorOrder}
            onSelectUnit={(id) => setSelectedUnit3D(id)}
            onIsolateFloor={setIsolatedFloorOrder}
          />
        </Card>
      )}

      {/* Contextual Add / Edit Floor Panel (Builder Only) */}
      {isBuilder && floorFormOpen && (
        <Card padding="lg" className="border-[#A7F3D0]">
          <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {editingFloor
                  ? `Edit Floor · ${formatShortId('FLR', editingFloor.id)}`
                  : `Register Floor under ${property.name}`}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Flat and shop counts are derived automatically from sub-properties registered on this floor.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFloorFormOpen(false)}
              aria-label="Close floor form"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleFloorSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Floor Number *"
                type="number"
                min={0}
                step={1}
                value={floorForm.floorNumber}
                onChange={(e) =>
                  setFloorForm({ ...floorForm, floorNumber: Number(e.target.value) })
                }
                hint="Use 0 for Ground Floor, 1 for First Floor, etc."
                required
              />
              <Input
                label="Floor Name *"
                value={floorForm.floorName}
                onChange={(e) => setFloorForm({ ...floorForm, floorName: e.target.value })}
                placeholder="e.g. Floor 5 or Ground Retail"
                required
              />
              <Input
                label={`Per Floor Area (${BRAND.areaUnit}) *`}
                type="number"
                min={1}
                step="any"
                value={floorForm.floorSizeSqFt}
                onChange={(e) =>
                  setFloorForm({ ...floorForm, floorSizeSqFt: Number(e.target.value) })
                }
                required
              />
            </div>

            {floorError && (
              <div
                className="rounded-[12px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-medium text-[#991B1B]"
                role="alert"
              >
                {floorError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <Button variant="secondary" onClick={() => setFloorFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editingFloor ? 'Save Floor Changes' : 'Register Floor'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Main Two-Column Details: Floors & Sub-Properties + Manager / Land / Parking */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Registered Floors + Registered Flats + Registered Shops */}
        <div className="xl:col-span-8 space-y-6">
          {/* Registered Floors */}
          <Card padding="none" className="overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#0F172A] inline-flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  Registered Floors ({propertyFloors.length})
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Select any floor to inspect registered flats and shops or add sub-properties.
                </p>
              </div>
              {isBuilder && (
                <Button variant="secondary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={openAddFloor}>
                  Add Floor
                </Button>
              )}
            </div>

            {propertyFloors.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#0F172A]">No floors registered yet</p>
                <p className="text-xs text-[#64748B]">
                  Add floors to this property before registering flats and shops.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                      <th className="py-3 px-4">Floor ID</th>
                      <th className="py-3 px-4">Floor Name</th>
                      <th className="py-3 px-4 text-right">Size ({BRAND.areaUnit})</th>
                      <th className="py-3 px-4 text-right">Flats</th>
                      <th className="py-3 px-4 text-right">Shops</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {propertyFloors.map((fl) => {
                      const counts = getFloorCounts(fl.id);
                      return (
                        <tr key={fl.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                            {formatShortId('FLR', fl.id)}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#0F172A]">
                            {fl.floorName}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">
                            {fl.floorSizeSqFt.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">
                            {counts.flats}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-[#0F172A]">
                            {counts.shops}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                leftIcon={<Eye className="w-3.5 h-3.5" />}
                                onClick={() => onOpenFloor(property.id, fl.id)}
                              >
                                Details
                              </Button>
                              {isBuilder && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                                  onClick={() => openEditFloor(fl)}
                                >
                                  Edit
                                </Button>
                              )}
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

          {/* Registered Flats & Shops Summary Tables */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0F172A] inline-flex items-center gap-2">
                  <Home className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  Registered Flats ({propertyFlats.length})
                </h2>
              </div>
              {propertyFlats.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">
                  No flats registered in {property.name}.
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] text-xs">
                  {propertyFlats.map((flat) => {
                    const fl = propertyFloors.find((f) => f.id === flat.floorId);
                    const slot = flat.parkingSlotId
                      ? propertyParking.find((s) => s.id === flat.parkingSlotId)
                      : null;
                    return (
                      <li key={flat.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#0F172A]">
                            Flat {flat.unitNumber}{' '}
                            <span className="font-mono-num font-normal text-[#64748B]">
                              · {formatShortId('FLAT', flat.id)}
                            </span>
                          </p>
                          <p className="text-[#64748B] mt-0.5">
                            {fl?.floorName} · {flat.carpetAreaSqFt}/{flat.builtUpAreaSqFt}{' '}
                            {BRAND.areaUnit}
                          </p>
                        </div>
                        <span className="font-mono-num text-[#334155]">
                          {slot ? slot.slotCode : 'No parking'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0F172A] inline-flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  Registered Shops ({propertyShops.length})
                </h2>
              </div>
              {propertyShops.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">
                  No shops registered in {property.name}.
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] text-xs">
                  {propertyShops.map((shop) => {
                    const fl = propertyFloors.find((f) => f.id === shop.floorId);
                    const slot = shop.parkingSlotId
                      ? propertyParking.find((s) => s.id === shop.parkingSlotId)
                      : null;
                    return (
                      <li key={shop.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#0F172A]">
                            Shop {shop.unitNumber}{' '}
                            <span className="font-mono-num font-normal text-[#64748B]">
                              · {formatShortId('SHOP', shop.id)}
                            </span>
                          </p>
                          <p className="text-[#64748B] mt-0.5">
                            {fl?.floorName} · {shop.carpetAreaSqFt}/{shop.builtUpAreaSqFt}{' '}
                            {BRAND.areaUnit}
                          </p>
                        </div>
                        <span className="font-mono-num text-[#334155]">
                          {slot ? slot.slotCode : 'No parking'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>

        {/* Right 4 Columns: Building Preview, Manager, Land Link, Parking Summary & Available Services */}
        <div className="xl:col-span-4 space-y-5">
          {/* Building / Office Preview */}
          <div
            onMouseEnter={() => setIsPreviewPaused(true)}
            onMouseLeave={() => setIsPreviewPaused(false)}
          >
            <Card padding="none" className="overflow-hidden">
            <PropertyImage
              src={activeBuildingImage}
              alt={property.name}
              aspectClass="aspect-[16/9]"
              className="w-full rounded-none border-0"
            />
            {buildingImages.length > 1 && (
              <div className="p-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-4 gap-2">
                {buildingImages.map((imgSrc, idx) => {
                  const isActive = idx === Math.min(selectedImageIndex, buildingImages.length - 1);
                  return (
                    <button
                      key={`${idx}-${imgSrc.slice(0, 24)}`}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative rounded-[8px] overflow-hidden border transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#047857] ring-2 ring-[#047857]/30'
                          : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                      aria-label={`Preview building photo ${idx + 1}`}
                    >
                      <PropertyImage
                        src={imgSrc}
                        alt={`${property.name} photo ${idx + 1}`}
                        aspectClass="aspect-[16/10]"
                        className="w-full rounded-none border-0"
                      />
                    </button>
                  );
                })}
              </div>
            )}
            <div className="px-4 py-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#0F172A]">Building Preview</span>
              <span className="text-[#64748B]">
                {buildingImages.length > 1
                  ? `${Math.min(selectedImageIndex + 1, buildingImages.length)} / ${buildingImages.length} photos`
                  : buildingImages.length === 1
                  ? 'Uploaded photo'
                  : 'No photo uploaded'}
              </span>
            </div>
            </Card>
          </div>

          {/* Assigned Manager & Linked Land */}
          <Card padding="md" className="space-y-4">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Ownership & Administration
            </h2>
            <dl className="divide-y divide-[#E2E8F0] text-xs">
              <div className="py-2.5 flex items-start justify-between gap-3">
                <dt className="text-[#64748B]">Parent Organization</dt>
                <dd className="font-semibold text-[#0F172A] text-right">{BRAND.name}</dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-3">
                <dt className="text-[#64748B] inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Property Manager
                </dt>
                <dd className="text-right">
                  {assignedManager ? (
                    <>
                      <p className="font-semibold text-[#0F172A]">{assignedManager.name}</p>
                      <p className="text-[#64748B]">{assignedManager.email}</p>
                      <p className="font-mono-num text-[#64748B]">
                        {assignedManager.contactNumber}
                      </p>
                    </>
                  ) : (
                    <span className="text-[#64748B]">Unassigned</span>
                  )}
                </dd>
              </div>
              <div className="py-2.5 flex items-start justify-between gap-3">
                <dt className="text-[#64748B]">Linked Land Asset</dt>
                <dd className="text-right">
                  {linkedLand ? (
                    <>
                      <p className="font-semibold text-[#0F172A]">{linkedLand.name}</p>
                      <p className="font-mono-num text-[#64748B]">
                        {linkedLand.id} · {linkedLand.surveyOrPlotNumber}
                      </p>
                    </>
                  ) : (
                    <span className="text-[#64748B]">No linked land record</span>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          {/* Parking Information */}
          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Parking Overview
              </h2>
              <button
                type="button"
                onClick={() => onOpenService('parking', property.id)}
                className="text-xs font-medium text-[#047857] hover:underline cursor-pointer"
              >
                Open Parking
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <p className="text-[#64748B]">Parking Spaces</p>
                <p className="font-mono-num text-sm font-semibold text-[#0F172A] mt-0.5">
                  {property.twoWheelerParkingSpaces.toLocaleString('en-IN')} 2W · {property.fourWheelerParkingSpaces.toLocaleString('en-IN')} 4W
                </p>
              </div>
              <div className="rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                <p className="text-[#64748B]">Allocated Bays</p>
                <p className="font-mono-num text-sm font-semibold text-[#0F172A] mt-0.5">
                  {allocatedCount} / {propertyParking.length}
                </p>
              </div>
            </div>
          </Card>

          {/* About Project, Amenities & Google Map Location */}
          {(property.aboutProject || (property.amenities && property.amenities.length > 0) || property.googleMapsUrl) && (
            <Card padding="md" className="space-y-4">
              {property.aboutProject && (
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0F172A]">
                    About Project
                  </h2>
                  <p className="text-xs text-[#475569] mt-1.5 leading-relaxed whitespace-pre-line">
                    {property.aboutProject}
                  </p>
                </div>
              )}

              {property.amenities && property.amenities.length > 0 && (
                <div className={property.aboutProject ? 'pt-3 border-t border-[#E2E8F0]' : ''}>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                    Building Amenities ({property.amenities.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {property.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-medium text-[#065F46]"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {property.googleMapsUrl && (
                <div className={(property.aboutProject || (property.amenities && property.amenities.length > 0)) ? 'pt-3 border-t border-[#E2E8F0]' : ''}>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                    Location Map
                  </h3>
                  <a
                    href={property.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#047857] hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}
            </Card>
          )}

          {/* Available Property Services (Exact 8 Modules) */}
          <Card padding="md" className="space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">
                Available Property Services
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Jump directly into any of the eight approved service modules scoped to{' '}
                {property.name}.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2">
              {SERVICE_LINKS.map((svc) => (
                <button
                  key={svc.key}
                  type="button"
                  onClick={() => onOpenService(svc.key, property.id)}
                  className="min-h-[46px] rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#ECFDF5]/60 hover:border-[#047857] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    {svc.icon}
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#0F172A]">
                        {svc.label}
                      </span>
                      <span className="block text-[11px] text-[#64748B] truncate">
                        {svc.desc}
                      </span>
                    </span>
                  </span>
                  <span className="text-xs font-medium text-[#047857] shrink-0">Open</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

