import React, { useMemo, useState } from 'react';
import { ArrowLeft, Edit3, Home, Layers, Plus, Store } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { formatShortId } from '../../i18n';
import { Role, SubPropertyRecord, SubPropertyType } from '../../mock/types';
import { useJasujaStore } from '../../state/JasujaStore';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';
import { SubPropertyFormPanel } from './SubPropertyRegistrationPage';

export interface FloorDetailPageProps {
  role: Role;
  propertyId: string;
  floorId: string;
  onBackToProperty: (propertyId: string) => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function FloorDetailPage({
  role,
  propertyId,
  floorId,
  onBackToProperty,
  onToast,
}: FloorDetailPageProps) {
  const { properties, floors, subProperties, parkingSlots, getFloorCounts } = useJasujaStore();
  const isBuilder = role === 'builder';

  const property = properties.find((p) => p.id === propertyId) ?? null;
  const floor = floors.find((f) => f.id === floorId && f.propertyId === propertyId) ?? null;

  const [activeFormType, setActiveFormType] = useState<SubPropertyType | null>(null);
  const [editingUnit, setEditingUnit] = useState<SubPropertyRecord | null>(null);

  const floorUnits = useMemo(
    () => subProperties.filter((u) => u.floorId === floorId && u.propertyId === propertyId),
    [subProperties, floorId, propertyId]
  );

  const floorFlats = useMemo(() => floorUnits.filter((u) => u.type === 'flat'), [floorUnits]);
  const floorShops = useMemo(() => floorUnits.filter((u) => u.type === 'shop'), [floorUnits]);

  if (!property || !floor) {
    return (
      <Card padding="lg" className="text-center space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#0F172A]">Floor not found</h2>
        <p className="text-sm text-[#64748B]">
          The selected floor does not exist under this property.
        </p>
        <Button
          variant="secondary"
          leftIcon={<ArrowLeft className="w-4 h-4" />}
          onClick={() => onBackToProperty(propertyId)}
        >
          Back to Property
        </Button>
      </Card>
    );
  }

  const derivedCounts = getFloorCounts(floor.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span className="font-mono-num font-semibold text-[#047857]">{formatShortId('FLR', floor.id)}</span>
            <span aria-hidden="true">·</span>
            <span>{property.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatShortId('PROP', property.id)}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] inline-flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-[#047857]" aria-hidden="true" />
            {floor.floorName}
          </h1>
          <p className="text-sm text-[#475569]">
            Floor plate size{' '}
            <span className="font-mono-num font-medium text-[#0F172A]">
              {floor.floorSizeSqFt.toLocaleString('en-IN')} {BRAND.areaUnit}
            </span>
            {' · '}Flat and shop counts are derived live from registered sub-properties.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={() => onBackToProperty(property.id)}
          >
            Back to {property.name}
          </Button>
          {isBuilder && (
            <>
              <Button
                variant="primary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  setEditingUnit(null);
                  setActiveFormType('flat');
                }}
              >
                Register Flat
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  setEditingUnit(null);
                  setActiveFormType('shop');
                }}
              >
                Register Shop
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Derived Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Floor Size</p>
          <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
            {floor.floorSizeSqFt.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[#64748B]">{BRAND.areaUnit}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Registered Flats</p>
          <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
            {derivedCounts.flats}
          </p>
          <p className="text-[11px] text-[#64748B]">Derived automatically</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Registered Shops</p>
          <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
            {derivedCounts.shops}
          </p>
          <p className="text-[11px] text-[#64748B]">Derived automatically</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#64748B]">Total Sub-Properties</p>
          <p className="font-mono-num text-xl font-semibold text-[#0F172A] mt-1">
            {derivedCounts.total}
          </p>
          <p className="text-[11px] text-[#64748B]">Flats + Shops</p>
        </Card>
      </div>

      {/* Contextual Flat / Shop Registration Form (Builder Only) */}
      {isBuilder && activeFormType && (
        <SubPropertyFormPanel
          unitType={activeFormType}
          editingUnit={editingUnit}
          lockedPropertyId={property.id}
          lockedFloorId={floor.id}
          onClose={() => {
            setActiveFormType(null);
            setEditingUnit(null);
          }}
          onSaved={(unit, isEdit) => {
            const label = unit.type === 'flat' ? 'Flat' : 'Shop';
            onToast(
              isEdit ? `${label} updated` : `${label} registered`,
              `${unit.id} · ${label} ${unit.unitNumber} saved on ${floor.floorName}.`,
              'success'
            );
            setActiveFormType(null);
            setEditingUnit(null);
          }}
        />
      )}

      {/* Registered Flats on this Floor */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#0F172A] inline-flex items-center gap-2">
            <Home className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            Flats on {floor.floorName} ({floorFlats.length})
          </h2>
          {isBuilder && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => {
                setEditingUnit(null);
                setActiveFormType('flat');
              }}
            >
              Add Flat
            </Button>
          )}
        </div>
        {floorFlats.length === 0 ? (
          <div className="p-6 text-sm text-[#64748B]">
            No flats are registered on {floor.floorName}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                  <th className="py-3 px-4">Flat ID</th>
                  <th className="py-3 px-4">Flat Number</th>
                  <th className="py-3 px-4 text-right">Carpet ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4 text-right">Built-up ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4 text-right">Balcony ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4">Parking</th>
                  {isBuilder && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {floorFlats.map((flat) => {
                  const slot = flat.parkingSlotId
                    ? parkingSlots.find((s) => s.id === flat.parkingSlotId)
                    : null;
                  return (
                    <tr key={flat.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                        {formatShortId('FLAT', flat.id)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F172A]">
                        Flat {flat.unitNumber}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        {flat.carpetAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        {flat.builtUpAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#475569]">
                        {flat.balconyAvailable
                          ? flat.balconyAreaSqFt.toLocaleString('en-IN')
                          : 'None'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {slot ? `${slot.slotCode} (${slot.zone})` : 'Not allocated'}
                      </td>
                      {isBuilder && (
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setEditingUnit(flat);
                              setActiveFormType('flat');
                            }}
                          >
                            Edit
                          </Button>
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

      {/* Registered Shops on this Floor */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#0F172A] inline-flex items-center gap-2">
            <Store className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            Shops on {floor.floorName} ({floorShops.length})
          </h2>
          {isBuilder && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => {
                setEditingUnit(null);
                setActiveFormType('shop');
              }}
            >
              Add Shop
            </Button>
          )}
        </div>
        {floorShops.length === 0 ? (
          <div className="p-6 text-sm text-[#64748B]">
            No shops are registered on {floor.floorName}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#475569]">
                  <th className="py-3 px-4">Shop ID</th>
                  <th className="py-3 px-4">Shop Number</th>
                  <th className="py-3 px-4 text-right">Carpet ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4 text-right">Built-up ({BRAND.areaUnit})</th>
                  <th className="py-3 px-4">Parking</th>
                  {isBuilder && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {floorShops.map((shop) => {
                  const slot = shop.parkingSlotId
                    ? parkingSlots.find((s) => s.id === shop.parkingSlotId)
                    : null;
                  return (
                    <tr key={shop.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono-num text-xs font-medium text-[#047857]">
                        {formatShortId('SHOP', shop.id)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#0F172A]">
                        Shop {shop.unitNumber}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        {shop.carpetAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">
                        {shop.builtUpAreaSqFt.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {slot ? `${slot.slotCode} (${slot.zone})` : 'Not allocated'}
                      </td>
                      {isBuilder && (
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setEditingUnit(shop);
                              setActiveFormType('shop');
                            }}
                          >
                            Edit
                          </Button>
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
  );
}
