import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  BUILDER_SUPER_ADMIN_USER,
  INITIAL_FLOORS,
  INITIAL_LAND_ASSETS,
  INITIAL_MANAGER_ASSIGNMENTS,
  INITIAL_OCCUPANTS,
  INITIAL_PARKING_SLOTS,
  INITIAL_PROPERTIES,
  INITIAL_PROPERTY_MANAGERS,
  INITIAL_SERVICES,
  INITIAL_SUB_PROPERTIES,
  JASUJA_ORGANIZATION,
  STAFF_USERS,
} from '../mock/data';
import {
  BuildingStyle,
  CleaningRecord,
  ElectricityRecord,
  FloorRecord,
  IncomeRecord,
  LandAssetRecord,
  ManagerPropertyAssignment,
  OccupantRecord,
  OccupantType,
  Organization,
  ParkingSlotRecord,
  PaymentBillType,
  PaymentMode,
  PaymentProofRecord,
  PropertyManagerRecord,
  PropertyRecord,
  PropertyServicesDataset,
  PropertyTaxRecord,
  PropertyType,
  RentAgreementRecord,
  Role,
  SecurityRecord,
  ServiceRequestRecord,
  SubPropertyRecord,
  SubPropertyType,
  SupportTicketCategory,
  SupportTicketMessage,
  SupportTicketRecord,
  SupportTicketStatus,
  UserRecord,
  VisitorParkingRecord,
} from '../mock/types';

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface PropertyFormInput {
  name: string;
  type: PropertyType;
  address: string;
  linkedLandId: string | null;
  landSizeSqFt: number;
  totalSizeSqFt: number;
  numberOfFloors: number;
  totalParkingAreaSqFt: number;
  assignedManagerId: string | null;
  style?: BuildingStyle;
}

export interface FloorFormInput {
  propertyId: string;
  floorNumber: number;
  floorName: string;
  floorSizeSqFt: number;
}

export interface SubPropertyFormInput {
  type: SubPropertyType;
  unitNumber: string;
  propertyId: string;
  floorId: string;
  carpetAreaSqFt: number;
  builtUpAreaSqFt: number;
  balconyAvailable: boolean;
  balconyAreaSqFt: number;
  parkingAvailable: boolean;
  parkingSlotId: string | null;
  occupancyStatus: 'occupied' | 'vacant';
}

export interface LandFormInput {
  name: string;
  location: string;
  surveyOrPlotNumber: string;
  totalAreaSqFt: number;
  linkedPropertyId: string | null;
}

export interface PropertyManagerFormInput {
  name: string;
  email: string;
  contactNumber: string;
  assignedPropertyIds: string[];
}

export interface ParkingSlotFormInput {
  propertyId: string;
  slotCode: string;
  zone: 'Basement' | 'Stilt' | 'Open';
  vehicleType: '4-Wheeler' | '2-Wheeler' | 'EV Bay';
  areaSqFt: number;
}

export interface OccupantOnboardingInput {
  occupantType: OccupantType;
  displayName: string;
  email: string;
  contactNumber: string;
  propertyId: string;
  subPropertyId: string;
  monthlyRent: number;
  securityDeposit: number;
  startDate: string;
  endDate: string;
  agreementPdfName?: string;
  agreementPdfSizeKb?: number;
  agreementPdfUrl?: string;
}

export interface PaymentProofSubmitInput {
  propertyId: string;
  subPropertyId: string | null;
  submittedByUserId: string;
  submittedByName: string;
  occupantType: OccupantType;
  billType: PaymentBillType;
  linkedRecordId: string;
  billLabel: string;
  amount: number;
  paymentMode: PaymentMode;
  transactionId: string;
  paymentDate: string;
  notes?: string;
  proofImageName: string;
  proofImageUrl: string;
}

export interface SupportTicketCreateInput {
  propertyId: string;
  subPropertyId: string;
  raisedByUserId: string;
  raisedByName: string;
  occupantType: OccupantType;
  subject: string;
  category: SupportTicketCategory;
  priority: 'Normal' | 'Urgent';
  message: string;
}

export interface SupportTicketReplyInput {
  senderUserId: string;
  senderName: string;
  senderRole: Role;
  body: string;
}

interface JasujaStoreContextValue {
  organization: Organization;
  users: UserRecord[];
  properties: PropertyRecord[];
  landAssets: LandAssetRecord[];
  floors: FloorRecord[];
  subProperties: SubPropertyRecord[];
  parkingSlots: ParkingSlotRecord[];
  propertyManagers: PropertyManagerRecord[];
  managerAssignments: ManagerPropertyAssignment[];
  occupants: OccupantRecord[];
  services: PropertyServicesDataset;

  // Derived selectors (single source of truth)
  getAssignedManagerForProperty: (propertyId: string) => PropertyManagerRecord | null;
  getAssignedPropertyIdsForManager: (managerId: string) => string[];
  getFloorCounts: (floorId: string) => { flats: number; shops: number; total: number };
  getPropertyCounts: (propertyId: string) => { floors: number; flats: number; shops: number; allocatedParking: number; totalParkingSlots: number };

  // Master registration & administration mutations (Builder — Super Admin)
  addProperty: (input: PropertyFormInput) => ActionResult<PropertyRecord>;
  updateProperty: (id: string, input: PropertyFormInput) => ActionResult<PropertyRecord>;

  addLandAsset: (input: LandFormInput) => ActionResult<LandAssetRecord>;
  updateLandAsset: (id: string, input: LandFormInput) => ActionResult<LandAssetRecord>;

  addFloor: (input: FloorFormInput) => ActionResult<FloorRecord>;
  updateFloor: (id: string, input: FloorFormInput) => ActionResult<FloorRecord>;

  addSubProperty: (input: SubPropertyFormInput) => ActionResult<SubPropertyRecord>;
  updateSubProperty: (id: string, input: SubPropertyFormInput) => ActionResult<SubPropertyRecord>;

  addPropertyManager: (input: PropertyManagerFormInput) => ActionResult<PropertyManagerRecord>;
  updatePropertyManager: (id: string, input: PropertyManagerFormInput) => ActionResult<PropertyManagerRecord>;

  onboardOccupant: (input: OccupantOnboardingInput) => ActionResult<OccupantRecord>;
  attachRentAgreementPdf: (
    agreementId: string,
    pdf: { name: string; sizeKb: number; url: string }
  ) => void;

  addParkingSlot: (input: ParkingSlotFormInput) => ActionResult<ParkingSlotRecord>;

  // Service & payment proof verification mutations
  addRentAgreement: (input: Omit<RentAgreementRecord, 'id'>) => ActionResult<RentAgreementRecord>;
  addIncomeRecord: (input: Omit<IncomeRecord, 'id'>) => ActionResult<IncomeRecord>;
  addCleaningRecord: (input: Omit<CleaningRecord, 'id'>) => ActionResult<CleaningRecord>;
  updateCleaningStatus: (id: string, status: CleaningRecord['status']) => void;
  addSecurityRecord: (input: Omit<SecurityRecord, 'id'>) => ActionResult<SecurityRecord>;
  addPropertyTaxRecord: (input: Omit<PropertyTaxRecord, 'id'>) => ActionResult<PropertyTaxRecord>;
  togglePropertyTaxStatus: (id: string) => void;
  addVisitorParkingRecord: (input: Omit<VisitorParkingRecord, 'id'>) => ActionResult<VisitorParkingRecord>;
  toggleVisitorParkingExit: (id: string) => void;
  addElectricityRecord: (input: Omit<ElectricityRecord, 'id'>) => ActionResult<ElectricityRecord>;
  toggleElectricityStatus: (id: string) => void;
  addServiceRequest: (
    input: Omit<ServiceRequestRecord, 'id' | 'createdAt' | 'status'>
  ) => ActionResult<ServiceRequestRecord>;
  updateServiceRequestStatus: (id: string, status: ServiceRequestRecord['status']) => void;
  submitPaymentProof: (input: PaymentProofSubmitInput) => ActionResult<PaymentProofRecord>;
  reviewPaymentProof: (
    proofId: string,
    decision: 'Approved' | 'Rejected',
    reviewerName: string,
    rejectionReason?: string
  ) => ActionResult<PaymentProofRecord>;
  createSupportTicket: (input: SupportTicketCreateInput) => ActionResult<SupportTicketRecord>;
  replyToSupportTicket: (
    ticketId: string,
    input: SupportTicketReplyInput
  ) => ActionResult<SupportTicketRecord>;
  updateSupportTicketStatus: (ticketId: string, status: SupportTicketStatus) => void;
}

const JasujaStoreContext = createContext<JasujaStoreContextValue | null>(null);

function nextId(prefix: string, items: Array<{ id: string }>): string {
  const maxNum = items.reduce((acc, item) => {
    const match = item.id.match(/(\d+)$/);
    const n = match ? Number.parseInt(match[1], 10) : 0;
    return Number.isNaN(n) ? acc : Math.max(acc, n);
  }, 0);
  return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultStyleForType(type: PropertyType): BuildingStyle {
  if (type === 'commercial') return 'stepped';
  if (type === 'mixed-use') return 'podium_tower';
  return 'slab';
}

function defaultImageForType(type: PropertyType): 'sahyadri' | 'kothrud' | 'baner' {
  if (type === 'commercial') return 'baner';
  if (type === 'mixed-use') return 'kothrud';
  return 'sahyadri';
}

export function JasujaStoreProvider({ children }: { children: React.ReactNode }) {
  const [properties, setProperties] = useState<PropertyRecord[]>(INITIAL_PROPERTIES);
  const [landAssets, setLandAssets] = useState<LandAssetRecord[]>(INITIAL_LAND_ASSETS);
  const [floors, setFloors] = useState<FloorRecord[]>(INITIAL_FLOORS);
  const [subProperties, setSubProperties] = useState<SubPropertyRecord[]>(INITIAL_SUB_PROPERTIES);
  const [parkingSlots, setParkingSlots] = useState<ParkingSlotRecord[]>(INITIAL_PARKING_SLOTS);
  const [propertyManagers, setPropertyManagers] = useState<PropertyManagerRecord[]>(
    INITIAL_PROPERTY_MANAGERS
  );
  const [managerAssignments, setManagerAssignments] = useState<ManagerPropertyAssignment[]>(
    INITIAL_MANAGER_ASSIGNMENTS
  );
  const [occupants, setOccupants] = useState<OccupantRecord[]>(INITIAL_OCCUPANTS);
  const [services, setServices] = useState<PropertyServicesDataset>(INITIAL_SERVICES);

  // Derive users list dynamically from Vijay Jasuja + Managers + Onboarded Tenants/Shopkeepers + Staff
  const users = useMemo<UserRecord[]>(() => {
    const managerUsers: UserRecord[] = propertyManagers.map((m) => ({
      id: `USR-${m.id}`,
      organizationId: m.organizationId,
      role: 'manager',
      roleTitle: 'Property Manager — Admin',
      displayName: m.name,
      email: m.email,
      contactNumber: m.contactNumber,
      managerId: m.id,
    }));
    const occupantUsers: UserRecord[] = occupants.map((o) => ({
      id: `USR-${o.id}`,
      organizationId: o.organizationId,
      role: 'tenant',
      roleTitle:
        o.occupantType === 'shopkeeper'
          ? 'Shopkeeper — Commercial Lessee'
          : 'Tenant — Resident',
      displayName: o.displayName,
      email: o.email,
      contactNumber: o.contactNumber,
      occupantId: o.id,
      occupantType: o.occupantType,
      tenantPropertyId: o.propertyId,
      tenantUnitId: o.subPropertyId,
    }));
    return [BUILDER_SUPER_ADMIN_USER, ...managerUsers, ...occupantUsers, ...STAFF_USERS];
  }, [propertyManagers, occupants]);

  const getAssignedManagerForProperty = useCallback(
    (propertyId: string): PropertyManagerRecord | null => {
      const assignment = managerAssignments.find((a) => a.propertyId === propertyId);
      if (!assignment) return null;
      return propertyManagers.find((m) => m.id === assignment.managerId) ?? null;
    },
    [managerAssignments, propertyManagers]
  );

  const getAssignedPropertyIdsForManager = useCallback(
    (managerId: string): string[] => {
      return managerAssignments
        .filter((a) => a.managerId === managerId)
        .map((a) => a.propertyId);
    },
    [managerAssignments]
  );

  const getFloorCounts = useCallback(
    (floorId: string) => {
      let flats = 0;
      let shops = 0;
      for (const u of subProperties) {
        if (u.floorId !== floorId) continue;
        if (u.type === 'flat') flats += 1;
        else shops += 1;
      }
      return { flats, shops, total: flats + shops };
    },
    [subProperties]
  );

  const getPropertyCounts = useCallback(
    (propertyId: string) => {
      const floorCount = floors.filter((f) => f.propertyId === propertyId).length;
      let flats = 0;
      let shops = 0;
      for (const u of subProperties) {
        if (u.propertyId !== propertyId) continue;
        if (u.type === 'flat') flats += 1;
        else shops += 1;
      }
      const propSlots = parkingSlots.filter((s) => s.propertyId === propertyId);
      const allocatedParking = propSlots.filter((s) => s.allocatedSubPropertyId !== null).length;
      return {
        floors: floorCount,
        flats,
        shops,
        allocatedParking,
        totalParkingSlots: propSlots.length,
      };
    },
    [floors, subProperties, parkingSlots]
  );

  // ---------------------------------------------------------------------------
  // Property Registration (Section 6)
  // ---------------------------------------------------------------------------
  const validateProperty = (input: PropertyFormInput, editingId?: string): string | null => {
    const name = input.name.trim();
    const address = input.address.trim();
    if (!name) return 'Property name is required.';
    if (!address) return 'Property address is required.';
    if (!(input.landSizeSqFt > 0)) return 'Land size must be greater than 0 sq. ft.';
    if (!(input.totalSizeSqFt > 0)) return 'Total property size must be greater than 0 sq. ft.';
    if (!Number.isInteger(input.numberOfFloors) || input.numberOfFloors < 1) {
      return 'Number of floors must be a whole number of at least 1.';
    }
    if (input.totalParkingAreaSqFt < 0 || Number.isNaN(input.totalParkingAreaSqFt)) {
      return 'Total parking area must be 0 or a positive value in sq. ft.';
    }
    const dupName = properties.some(
      (p) => p.id !== editingId && p.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (dupName) {
      return `A property named "${name}" is already registered under Jasuja Group.`;
    }
    if (input.linkedLandId) {
      const land = landAssets.find((l) => l.id === input.linkedLandId);
      if (!land) return 'Selected land record does not exist.';
      if (land.linkedPropertyId && land.linkedPropertyId !== editingId) {
        return `Land asset "${land.name}" is already linked to another property.`;
      }
    }
    if (input.assignedManagerId) {
      const mgr = propertyManagers.find((m) => m.id === input.assignedManagerId);
      if (!mgr) return 'Selected property manager does not exist.';
    }
    return null;
  };

  const addProperty = useCallback(
    (input: PropertyFormInput): ActionResult<PropertyRecord> => {
      const err = validateProperty(input);
      if (err) return { ok: false, error: err };

      const id = nextId('PROP', properties);
      const record: PropertyRecord = {
        id,
        organizationId: JASUJA_ORGANIZATION.id,
        name: input.name.trim(),
        type: input.type,
        address: input.address.trim(),
        linkedLandId: input.linkedLandId || null,
        landSizeSqFt: Number(input.landSizeSqFt),
        totalSizeSqFt: Number(input.totalSizeSqFt),
        numberOfFloors: Number(input.numberOfFloors),
        totalParkingAreaSqFt: Number(input.totalParkingAreaSqFt),
        style: input.style ?? defaultStyleForType(input.type),
        imageKey: defaultImageForType(input.type),
        createdAt: todayISO(),
      };

      setProperties((prev) => [...prev, record]);

      if (record.linkedLandId) {
        setLandAssets((prev) =>
          prev.map((l) =>
            l.id === record.linkedLandId ? { ...l, linkedPropertyId: record.id } : l
          )
        );
      }

      if (input.assignedManagerId) {
        setManagerAssignments((prev) => [
          ...prev.filter((a) => a.propertyId !== record.id),
          {
            managerId: input.assignedManagerId!,
            propertyId: record.id,
            assignedAt: todayISO(),
          },
        ]);
      }

      return { ok: true, data: record };
    },
    [properties, landAssets, propertyManagers]
  );

  const updateProperty = useCallback(
    (id: string, input: PropertyFormInput): ActionResult<PropertyRecord> => {
      const existing = properties.find((p) => p.id === id);
      if (!existing) return { ok: false, error: 'Property record not found.' };

      const err = validateProperty(input, id);
      if (err) return { ok: false, error: err };

      const updated: PropertyRecord = {
        ...existing,
        name: input.name.trim(),
        type: input.type,
        address: input.address.trim(),
        linkedLandId: input.linkedLandId || null,
        landSizeSqFt: Number(input.landSizeSqFt),
        totalSizeSqFt: Number(input.totalSizeSqFt),
        numberOfFloors: Number(input.numberOfFloors),
        totalParkingAreaSqFt: Number(input.totalParkingAreaSqFt),
        style: input.style ?? existing.style,
      };

      setProperties((prev) => prev.map((p) => (p.id === id ? updated : p)));

      // Synchronize bidirectional land link without duplicates
      setLandAssets((prev) =>
        prev.map((l) => {
          if (l.id === updated.linkedLandId) {
            return { ...l, linkedPropertyId: id };
          }
          if (l.linkedPropertyId === id) {
            return { ...l, linkedPropertyId: null };
          }
          return l;
        })
      );

      // Synchronize property manager assignment
      setManagerAssignments((prev) => {
        const filtered = prev.filter((a) => a.propertyId !== id);
        if (!input.assignedManagerId) return filtered;
        return [
          ...filtered,
          {
            managerId: input.assignedManagerId,
            propertyId: id,
            assignedAt: todayISO(),
          },
        ];
      });

      return { ok: true, data: updated };
    },
    [properties, landAssets, propertyManagers]
  );

  // ---------------------------------------------------------------------------
  // Land Registration (Section 9)
  // ---------------------------------------------------------------------------
  const validateLand = (input: LandFormInput, editingId?: string): string | null => {
    if (!input.name.trim()) return 'Land name or reference is required.';
    if (!input.location.trim()) return 'Land location or address is required.';
    if (!input.surveyOrPlotNumber.trim()) return 'Survey or plot number is required.';
    if (!(input.totalAreaSqFt > 0)) return 'Total land area must be greater than 0 sq. ft.';

    const dupSurvey = landAssets.some(
      (l) =>
        l.id !== editingId &&
        l.surveyOrPlotNumber.trim().toLowerCase() === input.surveyOrPlotNumber.trim().toLowerCase()
    );
    if (dupSurvey) {
      return `Survey / Plot number "${input.surveyOrPlotNumber.trim()}" is already registered.`;
    }

    if (input.linkedPropertyId) {
      const prop = properties.find((p) => p.id === input.linkedPropertyId);
      if (!prop) return 'Selected linked property does not exist.';
      if (prop.linkedLandId && prop.linkedLandId !== editingId) {
        return `Property "${prop.name}" is already linked to another land record.`;
      }
    }
    return null;
  };

  const addLandAsset = useCallback(
    (input: LandFormInput): ActionResult<LandAssetRecord> => {
      const err = validateLand(input);
      if (err) return { ok: false, error: err };

      const id = nextId('LAND', landAssets);
      const record: LandAssetRecord = {
        id,
        organizationId: JASUJA_ORGANIZATION.id,
        name: input.name.trim(),
        location: input.location.trim(),
        surveyOrPlotNumber: input.surveyOrPlotNumber.trim(),
        totalAreaSqFt: Number(input.totalAreaSqFt),
        linkedPropertyId: input.linkedPropertyId || null,
        createdAt: todayISO(),
      };

      setLandAssets((prev) => [...prev, record]);

      if (record.linkedPropertyId) {
        setProperties((prev) =>
          prev.map((p) =>
            p.id === record.linkedPropertyId
              ? { ...p, linkedLandId: record.id, landSizeSqFt: record.totalAreaSqFt }
              : p
          )
        );
      }

      return { ok: true, data: record };
    },
    [landAssets, properties]
  );

  const updateLandAsset = useCallback(
    (id: string, input: LandFormInput): ActionResult<LandAssetRecord> => {
      const existing = landAssets.find((l) => l.id === id);
      if (!existing) return { ok: false, error: 'Land asset not found.' };

      const err = validateLand(input, id);
      if (err) return { ok: false, error: err };

      const updated: LandAssetRecord = {
        ...existing,
        name: input.name.trim(),
        location: input.location.trim(),
        surveyOrPlotNumber: input.surveyOrPlotNumber.trim(),
        totalAreaSqFt: Number(input.totalAreaSqFt),
        linkedPropertyId: input.linkedPropertyId || null,
      };

      setLandAssets((prev) => prev.map((l) => (l.id === id ? updated : l)));

      setProperties((prev) =>
        prev.map((p) => {
          if (p.id === updated.linkedPropertyId) {
            return { ...p, linkedLandId: id, landSizeSqFt: updated.totalAreaSqFt };
          }
          if (p.linkedLandId === id) {
            return { ...p, linkedLandId: null };
          }
          return p;
        })
      );

      return { ok: true, data: updated };
    },
    [landAssets, properties]
  );

  // ---------------------------------------------------------------------------
  // Floor Registration (Section 7)
  // ---------------------------------------------------------------------------
  const validateFloor = (input: FloorFormInput, editingId?: string): string | null => {
    const prop = properties.find((p) => p.id === input.propertyId);
    if (!prop) return 'Floors must belong to a valid registered property.';
    if (!input.floorName.trim()) return 'Floor name or label is required.';
    if (!Number.isInteger(input.floorNumber) || input.floorNumber < 0) {
      return 'Floor number must be a whole number (0 for Ground Floor, 1, 2, ...).';
    }
    if (!(input.floorSizeSqFt > 0)) return 'Floor size must be greater than 0 sq. ft.';

    const dupNum = floors.some(
      (f) =>
        f.id !== editingId &&
        f.propertyId === input.propertyId &&
        f.floorNumber === input.floorNumber
    );
    if (dupNum) {
      return `Floor number ${input.floorNumber} is already registered in ${prop.name}.`;
    }

    const dupName = floors.some(
      (f) =>
        f.id !== editingId &&
        f.propertyId === input.propertyId &&
        f.floorName.trim().toLowerCase() === input.floorName.trim().toLowerCase()
    );
    if (dupName) {
      return `Floor "${input.floorName.trim()}" already exists in ${prop.name}.`;
    }

    return null;
  };

  const addFloor = useCallback(
    (input: FloorFormInput): ActionResult<FloorRecord> => {
      const err = validateFloor(input);
      if (err) return { ok: false, error: err };

      const record: FloorRecord = {
        id: nextId('FLR', floors),
        propertyId: input.propertyId,
        floorNumber: Number(input.floorNumber),
        floorName: input.floorName.trim(),
        floorSizeSqFt: Number(input.floorSizeSqFt),
      };

      setFloors((prev) => [...prev, record]);
      // Keep property's numberOfFloors at least equal to actual registered floor count
      setProperties((prev) =>
        prev.map((p) => {
          if (p.id !== input.propertyId) return p;
          const nextFloorCount = floors.filter((f) => f.propertyId === p.id).length + 1;
          return nextFloorCount > p.numberOfFloors
            ? { ...p, numberOfFloors: nextFloorCount }
            : p;
        })
      );

      return { ok: true, data: record };
    },
    [floors, properties]
  );

  const updateFloor = useCallback(
    (id: string, input: FloorFormInput): ActionResult<FloorRecord> => {
      const existing = floors.find((f) => f.id === id);
      if (!existing) return { ok: false, error: 'Floor record not found.' };

      const err = validateFloor(input, id);
      if (err) return { ok: false, error: err };

      const updated: FloorRecord = {
        ...existing,
        floorNumber: Number(input.floorNumber),
        floorName: input.floorName.trim(),
        floorSizeSqFt: Number(input.floorSizeSqFt),
      };

      setFloors((prev) => prev.map((f) => (f.id === id ? updated : f)));
      return { ok: true, data: updated };
    },
    [floors, properties]
  );

  // ---------------------------------------------------------------------------
  // Sub-Property Registration: Flats & Shops (Section 8)
  // ---------------------------------------------------------------------------
  const validateSubProperty = (
    input: SubPropertyFormInput,
    editingId?: string
  ): string | null => {
    const unitNum = input.unitNumber.trim();
    if (!unitNum) {
      return `${input.type === 'flat' ? 'Flat' : 'Shop'} number is required.`;
    }
    const prop = properties.find((p) => p.id === input.propertyId);
    if (!prop) return 'Select a valid parent property.';

    const floor = floors.find((f) => f.id === input.floorId);
    if (!floor || floor.propertyId !== prop.id) {
      return 'Selected floor does not belong to the selected property.';
    }

    const dupUnit = subProperties.some(
      (u) =>
        u.id !== editingId &&
        u.floorId === floor.id &&
        u.type === input.type &&
        u.unitNumber.trim().toLowerCase() === unitNum.toLowerCase()
    );
    if (dupUnit) {
      return `${input.type === 'flat' ? 'Flat' : 'Shop'} ${unitNum} is already registered on ${floor.floorName} of ${prop.name}.`;
    }

    if (!(input.carpetAreaSqFt > 0)) {
      return 'Carpet area must be a positive number (sq. ft.).';
    }
    if (!(input.builtUpAreaSqFt > 0)) {
      return 'Built-up area must be a positive number (sq. ft.).';
    }
    if (input.carpetAreaSqFt > input.builtUpAreaSqFt) {
      return 'Carpet area cannot exceed built-up area.';
    }

    if (input.type === 'flat' && input.balconyAvailable) {
      if (!(input.balconyAreaSqFt > 0)) {
        return 'Balcony area must be a positive number when balcony is available.';
      }
    }

    if (input.parkingAvailable) {
      if (!input.parkingSlotId) {
        return 'Select a valid parking slot when parking is marked as available.';
      }
      const slot = parkingSlots.find((s) => s.id === input.parkingSlotId);
      if (!slot || slot.propertyId !== prop.id) {
        return 'Selected parking slot does not belong to this property.';
      }
      if (slot.allocatedSubPropertyId && slot.allocatedSubPropertyId !== editingId) {
        return `Parking slot ${slot.slotCode} is already allocated to another unit.`;
      }
    }

    return null;
  };

  const addSubProperty = useCallback(
    (input: SubPropertyFormInput): ActionResult<SubPropertyRecord> => {
      const err = validateSubProperty(input);
      if (err) return { ok: false, error: err };

      const prefix = input.type === 'flat' ? 'FLAT' : 'SHOP';
      const id = nextId(
        prefix,
        subProperties.filter((u) => u.type === input.type)
      );

      const record: SubPropertyRecord = {
        id,
        type: input.type,
        unitNumber: input.unitNumber.trim(),
        propertyId: input.propertyId,
        floorId: input.floorId,
        carpetAreaSqFt: Number(input.carpetAreaSqFt),
        builtUpAreaSqFt: Number(input.builtUpAreaSqFt),
        balconyAvailable: input.type === 'flat' ? Boolean(input.balconyAvailable) : false,
        balconyAreaSqFt:
          input.type === 'flat' && input.balconyAvailable ? Number(input.balconyAreaSqFt) : 0,
        parkingAvailable: Boolean(input.parkingAvailable),
        parkingSlotId: input.parkingAvailable ? input.parkingSlotId : null,
        occupancyStatus: input.occupancyStatus,
      };

      setSubProperties((prev) => [...prev, record]);

      if (record.parkingSlotId) {
        setParkingSlots((prev) =>
          prev.map((slot) =>
            slot.id === record.parkingSlotId
              ? { ...slot, allocatedSubPropertyId: record.id }
              : slot
          )
        );
      }

      return { ok: true, data: record };
    },
    [properties, floors, subProperties, parkingSlots]
  );

  const updateSubProperty = useCallback(
    (id: string, input: SubPropertyFormInput): ActionResult<SubPropertyRecord> => {
      const existing = subProperties.find((u) => u.id === id);
      if (!existing) return { ok: false, error: 'Sub-property record not found.' };

      const err = validateSubProperty(input, id);
      if (err) return { ok: false, error: err };

      const updated: SubPropertyRecord = {
        ...existing,
        unitNumber: input.unitNumber.trim(),
        propertyId: input.propertyId,
        floorId: input.floorId,
        carpetAreaSqFt: Number(input.carpetAreaSqFt),
        builtUpAreaSqFt: Number(input.builtUpAreaSqFt),
        balconyAvailable: existing.type === 'flat' ? Boolean(input.balconyAvailable) : false,
        balconyAreaSqFt:
          existing.type === 'flat' && input.balconyAvailable ? Number(input.balconyAreaSqFt) : 0,
        parkingAvailable: Boolean(input.parkingAvailable),
        parkingSlotId: input.parkingAvailable ? input.parkingSlotId : null,
        occupancyStatus: input.occupancyStatus,
      };

      setSubProperties((prev) => prev.map((u) => (u.id === id ? updated : u)));

      setParkingSlots((prev) =>
        prev.map((slot) => {
          if (slot.id === updated.parkingSlotId) {
            return { ...slot, allocatedSubPropertyId: id };
          }
          if (slot.allocatedSubPropertyId === id) {
            return { ...slot, allocatedSubPropertyId: null };
          }
          return slot;
        })
      );

      return { ok: true, data: updated };
    },
    [properties, floors, subProperties, parkingSlots]
  );

  // ---------------------------------------------------------------------------
  // Property Manager Management (Section 10)
  // ---------------------------------------------------------------------------
  const validateManager = (
    input: PropertyManagerFormInput,
    editingId?: string
  ): string | null => {
    if (!input.name.trim()) return 'Manager name is required.';
    const email = input.email.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Enter a valid email address.';
    }
    if (!input.contactNumber.trim() || input.contactNumber.trim().length < 7) {
      return 'Enter a valid contact number.';
    }
    const dupEmail = propertyManagers.some(
      (m) => m.id !== editingId && m.email.trim().toLowerCase() === email
    );
    if (dupEmail) return 'A property manager with this email address already exists.';
    return null;
  };

  const addPropertyManager = useCallback(
    (input: PropertyManagerFormInput): ActionResult<PropertyManagerRecord> => {
      const err = validateManager(input);
      if (err) return { ok: false, error: err };

      const id = nextId('MGR', propertyManagers);
      const record: PropertyManagerRecord = {
        id,
        organizationId: JASUJA_ORGANIZATION.id,
        name: input.name.trim(),
        email: input.email.trim(),
        contactNumber: input.contactNumber.trim(),
        createdAt: todayISO(),
      };

      setPropertyManagers((prev) => [...prev, record]);

      if (input.assignedPropertyIds.length > 0) {
        const assignedSet = new Set(input.assignedPropertyIds);
        setManagerAssignments((prev) => [
          ...prev.filter((a) => !assignedSet.has(a.propertyId)),
          ...input.assignedPropertyIds.map((propertyId) => ({
            managerId: id,
            propertyId,
            assignedAt: todayISO(),
          })),
        ]);
      }

      return { ok: true, data: record };
    },
    [propertyManagers]
  );

  const updatePropertyManager = useCallback(
    (id: string, input: PropertyManagerFormInput): ActionResult<PropertyManagerRecord> => {
      const existing = propertyManagers.find((m) => m.id === id);
      if (!existing) return { ok: false, error: 'Property manager not found.' };

      const err = validateManager(input, id);
      if (err) return { ok: false, error: err };

      const updated: PropertyManagerRecord = {
        ...existing,
        name: input.name.trim(),
        email: input.email.trim(),
        contactNumber: input.contactNumber.trim(),
      };

      setPropertyManagers((prev) => prev.map((m) => (m.id === id ? updated : m)));

      // Replace all assignments for this manager AND reassign selected properties cleanly
      const selectedSet = new Set(input.assignedPropertyIds);
      setManagerAssignments((prev) => [
        ...prev.filter((a) => a.managerId !== id && !selectedSet.has(a.propertyId)),
        ...input.assignedPropertyIds.map((propertyId) => ({
          managerId: id,
          propertyId,
          assignedAt: todayISO(),
        })),
      ]);

      return { ok: true, data: updated };
    },
    [propertyManagers]
  );

  // ---------------------------------------------------------------------------
  // Parking Slot Addition
  // ---------------------------------------------------------------------------
  const addParkingSlot = useCallback(
    (input: ParkingSlotFormInput): ActionResult<ParkingSlotRecord> => {
      if (!properties.some((p) => p.id === input.propertyId)) {
        return { ok: false, error: 'Select a valid property for this parking slot.' };
      }
      const code = input.slotCode.trim().toUpperCase();
      if (!code) return { ok: false, error: 'Parking slot code is required.' };
      if (!(input.areaSqFt > 0)) return { ok: false, error: 'Parking bay area must be positive.' };

      const dup = parkingSlots.some(
        (s) => s.propertyId === input.propertyId && s.slotCode.toUpperCase() === code
      );
      if (dup) return { ok: false, error: `Parking slot ${code} already exists in this property.` };

      const record: ParkingSlotRecord = {
        id: nextId('PRK', parkingSlots),
        propertyId: input.propertyId,
        slotCode: code,
        zone: input.zone,
        vehicleType: input.vehicleType,
        areaSqFt: Number(input.areaSqFt),
        allocatedSubPropertyId: null,
      };
      setParkingSlots((prev) => [...prev, record]);
      return { ok: true, data: record };
    },
    [properties, parkingSlots]
  );

  // ---------------------------------------------------------------------------
  // Basic Service Record Operations (Section 11)
  // ---------------------------------------------------------------------------
  const addRentAgreement = useCallback(
    (input: Omit<RentAgreementRecord, 'id'>): ActionResult<RentAgreementRecord> => {
      if (!input.propertyId || !input.subPropertyId) {
        return { ok: false, error: 'Select a valid property and flat/shop.' };
      }
      if (!input.occupantName.trim()) return { ok: false, error: 'Occupant name is required.' };
      if (!(input.monthlyRent > 0)) return { ok: false, error: 'Monthly rent must be positive.' };
      const record: RentAgreementRecord = {
        ...input,
        id: nextId('AGR', services.rentAgreements),
        occupantName: input.occupantName.trim(),
      };
      setServices((prev) => ({
        ...prev,
        rentAgreements: [record, ...prev.rentAgreements],
      }));
      return { ok: true, data: record };
    },
    [services.rentAgreements]
  );

  const addIncomeRecord = useCallback(
    (input: Omit<IncomeRecord, 'id'>): ActionResult<IncomeRecord> => {
      if (!input.propertyId) return { ok: false, error: 'Property is required.' };
      if (!input.title.trim()) return { ok: false, error: 'Income description is required.' };
      if (!(input.amount > 0)) return { ok: false, error: 'Amount must be greater than 0.' };
      const record: IncomeRecord = {
        ...input,
        id: nextId('INC', services.incomeRecords),
        title: input.title.trim(),
        referenceCode: input.referenceCode.trim() || `REF-${Date.now().toString().slice(-6)}`,
      };
      setServices((prev) => ({
        ...prev,
        incomeRecords: [record, ...prev.incomeRecords],
      }));
      return { ok: true, data: record };
    },
    [services.incomeRecords]
  );

  const addCleaningRecord = useCallback(
    (input: Omit<CleaningRecord, 'id'>): ActionResult<CleaningRecord> => {
      if (!input.propertyId || !input.zone.trim() || !input.teamOrVendor.trim()) {
        return { ok: false, error: 'Property, zone, and housekeeping team are required.' };
      }
      const record: CleaningRecord = {
        ...input,
        id: nextId('CLN', services.cleaningRecords),
        zone: input.zone.trim(),
        teamOrVendor: input.teamOrVendor.trim(),
      };
      setServices((prev) => ({
        ...prev,
        cleaningRecords: [record, ...prev.cleaningRecords],
      }));
      return { ok: true, data: record };
    },
    [services.cleaningRecords]
  );

  const addSecurityRecord = useCallback(
    (input: Omit<SecurityRecord, 'id'>): ActionResult<SecurityRecord> => {
      if (!input.propertyId || !input.postName.trim() || !input.agencyName.trim()) {
        return { ok: false, error: 'Property, security post, and agency are required.' };
      }
      if (!(input.guardsOnDuty > 0)) return { ok: false, error: 'Guards count must be at least 1.' };
      const record: SecurityRecord = {
        ...input,
        id: nextId('SEC', services.securityRecords),
        postName: input.postName.trim(),
        agencyName: input.agencyName.trim(),
      };
      setServices((prev) => ({
        ...prev,
        securityRecords: [record, ...prev.securityRecords],
      }));
      return { ok: true, data: record };
    },
    [services.securityRecords]
  );

  const addPropertyTaxRecord = useCallback(
    (input: Omit<PropertyTaxRecord, 'id'>): ActionResult<PropertyTaxRecord> => {
      if (!input.propertyId || !input.assessmentYear.trim() || !input.municipalAccountNo.trim()) {
        return { ok: false, error: 'Property, assessment year, and municipal account are required.' };
      }
      if (!(input.assessedAmount > 0)) return { ok: false, error: 'Tax amount must be positive.' };
      const record: PropertyTaxRecord = {
        ...input,
        id: nextId('TAX', services.propertyTaxRecords),
        assessmentYear: input.assessmentYear.trim(),
        municipalAccountNo: input.municipalAccountNo.trim(),
      };
      setServices((prev) => ({
        ...prev,
        propertyTaxRecords: [record, ...prev.propertyTaxRecords],
      }));
      return { ok: true, data: record };
    },
    [services.propertyTaxRecords]
  );

  const addVisitorParkingRecord = useCallback(
    (input: Omit<VisitorParkingRecord, 'id'>): ActionResult<VisitorParkingRecord> => {
      if (!input.propertyId || !input.visitorName.trim() || !input.vehicleNumber.trim()) {
        return { ok: false, error: 'Property, visitor name, and vehicle number are required.' };
      }
      const record: VisitorParkingRecord = {
        ...input,
        id: nextId('VPK', services.visitorParkingRecords),
        visitorName: input.visitorName.trim(),
        vehicleNumber: input.vehicleNumber.trim().toUpperCase(),
        visitorBayCode: input.visitorBayCode.trim().toUpperCase() || 'VP-01',
      };
      setServices((prev) => ({
        ...prev,
        visitorParkingRecords: [record, ...prev.visitorParkingRecords],
      }));
      return { ok: true, data: record };
    },
    [services.visitorParkingRecords]
  );

  const toggleVisitorParkingExit = useCallback((id: string) => {
    setServices((prev) => ({
      ...prev,
      visitorParkingRecords: prev.visitorParkingRecords.map((r) =>
        r.id === id ? { ...r, status: r.status === 'Parked' ? 'Exited' : 'Parked' } : r
      ),
    }));
  }, []);

  const addElectricityRecord = useCallback(
    (input: Omit<ElectricityRecord, 'id'>): ActionResult<ElectricityRecord> => {
      if (!input.propertyId || !input.meterNumber.trim() || !input.billingMonth.trim()) {
        return { ok: false, error: 'Property, meter number, and billing month are required.' };
      }
      if (input.scope === 'Unit' && !input.subPropertyId) {
        return { ok: false, error: 'Select a flat or shop for unit-level electricity records.' };
      }
      if (input.unitsConsumedKwh < 0 || input.amount < 0) {
        return { ok: false, error: 'Units consumed and amount cannot be negative.' };
      }
      const record: ElectricityRecord = {
        ...input,
        id: nextId('ELC', services.electricityRecords),
        meterNumber: input.meterNumber.trim().toUpperCase(),
        billingMonth: input.billingMonth.trim(),
        subPropertyId: input.scope === 'Unit' ? input.subPropertyId : null,
      };
      setServices((prev) => ({
        ...prev,
        electricityRecords: [record, ...prev.electricityRecords],
      }));
      return { ok: true, data: record };
    },
    [services.electricityRecords]
  );

  const updateCleaningStatus = useCallback((id: string, status: CleaningRecord['status']) => {
    setServices((prev) => ({
      ...prev,
      cleaningRecords: prev.cleaningRecords.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              lastServicedDate: status === 'Completed' ? todayISO() : c.lastServicedDate,
            }
          : c
      ),
    }));
  }, []);

  const togglePropertyTaxStatus = useCallback((id: string) => {
    setServices((prev) => ({
      ...prev,
      propertyTaxRecords: prev.propertyTaxRecords.map((t) =>
        t.id === id ? { ...t, status: t.status === 'Paid' ? 'Pending' : 'Paid' } : t
      ),
    }));
  }, []);

  const toggleElectricityStatus = useCallback((id: string) => {
    setServices((prev) => ({
      ...prev,
      electricityRecords: prev.electricityRecords.map((e) =>
        e.id === id ? { ...e, status: e.status === 'Paid' ? 'Due' : 'Paid' } : e
      ),
    }));
  }, []);

  const addServiceRequest = useCallback(
    (
      input: Omit<ServiceRequestRecord, 'id' | 'createdAt' | 'status'>
    ): ActionResult<ServiceRequestRecord> => {
      if (!input.propertyId || !input.subPropertyId || !input.summary.trim()) {
        return { ok: false, error: 'Please describe your service request before submitting.' };
      }
      const record: ServiceRequestRecord = {
        ...input,
        id: nextId('REQ', services.serviceRequests),
        summary: input.summary.trim(),
        createdAt: todayISO(),
        status: 'Open',
      };
      setServices((prev) => ({
        ...prev,
        serviceRequests: [record, ...prev.serviceRequests],
      }));
      return { ok: true, data: record };
    },
    [services.serviceRequests]
  );

  const updateServiceRequestStatus = useCallback(
    (id: string, status: ServiceRequestRecord['status']) => {
      setServices((prev) => ({
        ...prev,
        serviceRequests: prev.serviceRequests.map((r) => (r.id === id ? { ...r, status } : r)),
      }));
    },
    []
  );

  // Unified Tenant & Shopkeeper Onboarding (Super Admin & Scoped Property Manager)
  const onboardOccupant = useCallback(
    (input: OccupantOnboardingInput): ActionResult<OccupantRecord> => {
      if (!input.displayName.trim()) {
        return { ok: false, error: 'Tenant or shopkeeper name is required.' };
      }
      if (!input.email.trim() || !input.email.includes('@')) {
        return { ok: false, error: 'Enter a valid email address for portal access.' };
      }
      if (!input.contactNumber.trim()) {
        return { ok: false, error: 'Contact number is required.' };
      }
      const unit = subProperties.find(
        (u) => u.id === input.subPropertyId && u.propertyId === input.propertyId
      );
      if (!unit) {
        return { ok: false, error: 'Select a valid property and flat/shop unit.' };
      }
      if (!(input.monthlyRent > 0)) {
        return { ok: false, error: 'Monthly rent must be greater than 0.' };
      }
      if (input.securityDeposit < 0) {
        return { ok: false, error: 'Security deposit cannot be negative.' };
      }
      if (!input.startDate || !input.endDate) {
        return { ok: false, error: 'Lease start date and end date are required.' };
      }
      const duplicateEmail = occupants.some(
        (o) => o.email.trim().toLowerCase() === input.email.trim().toLowerCase()
      );
      if (duplicateEmail) {
        return { ok: false, error: 'An occupant account with this email already exists.' };
      }

      const agreementId = nextId('AGR', services.rentAgreements);
      const occupantId = nextId('OCC', occupants);

      const newAgreement: RentAgreementRecord = {
        id: agreementId,
        propertyId: input.propertyId,
        subPropertyId: input.subPropertyId,
        occupantName: input.displayName.trim(),
        monthlyRent: Number(input.monthlyRent),
        securityDeposit: Number(input.securityDeposit),
        startDate: input.startDate,
        endDate: input.endDate,
        status: 'Active',
        agreementPdfName: input.agreementPdfName,
        agreementPdfSizeKb: input.agreementPdfSizeKb,
        agreementPdfUrl: input.agreementPdfUrl,
      };

      const newOccupant: OccupantRecord = {
        id: occupantId,
        organizationId: JASUJA_ORGANIZATION.id,
        occupantType: input.occupantType,
        displayName: input.displayName.trim(),
        email: input.email.trim(),
        contactNumber: input.contactNumber.trim(),
        propertyId: input.propertyId,
        subPropertyId: input.subPropertyId,
        agreementId,
        createdAt: todayISO(),
      };

      setOccupants((prev) => [newOccupant, ...prev]);
      setSubProperties((prev) =>
        prev.map((u) => (u.id === input.subPropertyId ? { ...u, occupancyStatus: 'occupied' } : u))
      );
      setServices((prev) => ({
        ...prev,
        rentAgreements: [newAgreement, ...prev.rentAgreements],
      }));

      return { ok: true, data: newOccupant };
    },
    [occupants, subProperties, services.rentAgreements]
  );

  const attachRentAgreementPdf = useCallback(
    (agreementId: string, pdf: { name: string; sizeKb: number; url: string }) => {
      setServices((prev) => ({
        ...prev,
        rentAgreements: prev.rentAgreements.map((a) =>
          a.id === agreementId
            ? {
                ...a,
                agreementPdfName: pdf.name,
                agreementPdfSizeKb: pdf.sizeKb,
                agreementPdfUrl: pdf.url,
              }
            : a
        ),
      }));
    },
    []
  );

  // Manual Payment Proof Upload (Tenant / Shopkeeper — No Payment Gateway)
  const submitPaymentProof = useCallback(
    (input: PaymentProofSubmitInput): ActionResult<PaymentProofRecord> => {
      if (!input.transactionId.trim()) {
        return { ok: false, error: 'Transaction ID / UTR reference is required.' };
      }
      if (!(input.amount > 0)) {
        return { ok: false, error: 'Payment amount must be greater than 0.' };
      }
      if (!input.proofImageUrl) {
        return { ok: false, error: 'Please upload a payment receipt image before submitting.' };
      }

      const nowStamp = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date());

      const record: PaymentProofRecord = {
        ...input,
        id: nextId('PAY', services.paymentProofs),
        transactionId: input.transactionId.trim().toUpperCase(),
        notes: input.notes?.trim(),
        status: 'Pending Verification',
        submittedAt: nowStamp,
      };

      setServices((prev) => ({
        ...prev,
        paymentProofs: [record, ...prev.paymentProofs],
        electricityRecords:
          input.billType === 'electricity'
            ? prev.electricityRecords.map((e) =>
                e.id === input.linkedRecordId ? { ...e, status: 'Pending Verification' } : e
              )
            : prev.electricityRecords,
        propertyTaxRecords:
          input.billType === 'property-tax'
            ? prev.propertyTaxRecords.map((t) =>
                t.id === input.linkedRecordId ? { ...t, status: 'Pending Verification' } : t
              )
            : prev.propertyTaxRecords,
      }));

      return { ok: true, data: record };
    },
    [services.paymentProofs]
  );

  // Payment Proof Verification (Property Manager + Super Admin Vijay Jasuja Override)
  const reviewPaymentProof = useCallback(
    (
      proofId: string,
      decision: 'Approved' | 'Rejected',
      reviewerName: string,
      rejectionReason?: string
    ): ActionResult<PaymentProofRecord> => {
      const existing = services.paymentProofs.find((p) => p.id === proofId);
      if (!existing) return { ok: false, error: 'Payment proof record not found.' };

      if (decision === 'Rejected' && (!rejectionReason || !rejectionReason.trim())) {
        return { ok: false, error: 'Please enter a rejection reason so the occupant can correct it.' };
      }

      const updated: PaymentProofRecord = {
        ...existing,
        status: decision,
        reviewedBy: reviewerName,
        reviewedAt: todayISO(),
        rejectionReason: decision === 'Rejected' ? rejectionReason?.trim() : undefined,
      };

      setServices((prev) => {
        const nextElectricity =
          existing.billType === 'electricity'
            ? prev.electricityRecords.map((e) =>
                e.id === existing.linkedRecordId
                  ? { ...e, status: decision === 'Approved' ? ('Paid' as const) : ('Due' as const) }
                  : e
              )
            : prev.electricityRecords;

        const nextTax =
          existing.billType === 'property-tax'
            ? prev.propertyTaxRecords.map((t) =>
                t.id === existing.linkedRecordId
                  ? {
                      ...t,
                      status: decision === 'Approved' ? ('Paid' as const) : ('Pending' as const),
                    }
                  : t
              )
            : prev.propertyTaxRecords;

        let nextIncome = prev.incomeRecords;
        if (decision === 'Approved' && existing.billType === 'rent') {
          const alreadyLogged = prev.incomeRecords.some(
            (i) => i.referenceCode === existing.transactionId
          );
          if (!alreadyLogged) {
            nextIncome = [
              {
                id: nextId('INC', prev.incomeRecords),
                propertyId: existing.propertyId,
                subPropertyId: existing.subPropertyId,
                category: 'rental',
                title: `${existing.billLabel} (Verified)`,
                amount: existing.amount,
                recordedDate: existing.paymentDate,
                referenceCode: existing.transactionId,
                status: 'Received',
              },
              ...prev.incomeRecords,
            ];
          }
        }

        return {
          ...prev,
          paymentProofs: prev.paymentProofs.map((p) => (p.id === proofId ? updated : p)),
          electricityRecords: nextElectricity,
          propertyTaxRecords: nextTax,
          incomeRecords: nextIncome,
        };
      });

      return { ok: true, data: updated };
    },
    [services.paymentProofs]
  );

  // Two-Way Support Tickets (Tenants & Shopkeepers raise queries; Property Managers & Super Admin reply)
  const createSupportTicket = useCallback(
    (input: SupportTicketCreateInput): ActionResult<SupportTicketRecord> => {
      if (!input.subject.trim()) {
        return { ok: false, error: 'Please enter a short subject for your query.' };
      }
      if (!input.message.trim()) {
        return { ok: false, error: 'Please describe your question or request.' };
      }

      const nowStamp = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date());

      const ticketId = nextId('TKT', services.supportTickets);
      const firstMessage: SupportTicketMessage = {
        id: `MSG-${Date.now()}`,
        senderUserId: input.raisedByUserId,
        senderName: input.raisedByName,
        senderRole: 'tenant',
        body: input.message.trim(),
        sentAt: nowStamp,
      };

      const record: SupportTicketRecord = {
        id: ticketId,
        propertyId: input.propertyId,
        subPropertyId: input.subPropertyId,
        raisedByUserId: input.raisedByUserId,
        raisedByName: input.raisedByName,
        occupantType: input.occupantType,
        subject: input.subject.trim(),
        category: input.category,
        priority: input.priority,
        status: 'Open',
        createdAt: nowStamp,
        updatedAt: nowStamp,
        messages: [firstMessage],
      };

      setServices((prev) => ({
        ...prev,
        supportTickets: [record, ...prev.supportTickets],
      }));

      return { ok: true, data: record };
    },
    [services.supportTickets]
  );

  const replyToSupportTicket = useCallback(
    (ticketId: string, input: SupportTicketReplyInput): ActionResult<SupportTicketRecord> => {
      const existing = services.supportTickets.find((t) => t.id === ticketId);
      if (!existing) return { ok: false, error: 'Support ticket not found.' };
      if (!input.body.trim()) {
        return { ok: false, error: 'Reply message cannot be empty.' };
      }

      const nowStamp = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date());

      const nextMessage: SupportTicketMessage = {
        id: `MSG-${Date.now()}`,
        senderUserId: input.senderUserId,
        senderName: input.senderName,
        senderRole: input.senderRole,
        body: input.body.trim(),
        sentAt: nowStamp,
      };

      const nextStatus: SupportTicketStatus =
        input.senderRole === 'manager' || input.senderRole === 'builder' ? 'Replied' : 'Open';

      const updated: SupportTicketRecord = {
        ...existing,
        status: nextStatus,
        updatedAt: nowStamp,
        messages: [...existing.messages, nextMessage],
      };

      setServices((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) => (t.id === ticketId ? updated : t)),
      }));

      return { ok: true, data: updated };
    },
    [services.supportTickets]
  );

  const updateSupportTicketStatus = useCallback(
    (ticketId: string, status: SupportTicketStatus) => {
      const nowStamp = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date());
      setServices((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId ? { ...t, status, updatedAt: nowStamp } : t
        ),
      }));
    },
    []
  );

  const value = useMemo<JasujaStoreContextValue>(
    () => ({
      organization: JASUJA_ORGANIZATION,
      users,
      properties,
      landAssets,
      floors,
      subProperties,
      parkingSlots,
      propertyManagers,
      managerAssignments,
      occupants,
      services,
      getAssignedManagerForProperty,
      getAssignedPropertyIdsForManager,
      getFloorCounts,
      getPropertyCounts,
      addProperty,
      updateProperty,
      addLandAsset,
      updateLandAsset,
      addFloor,
      updateFloor,
      addSubProperty,
      updateSubProperty,
      addPropertyManager,
      updatePropertyManager,
      onboardOccupant,
      attachRentAgreementPdf,
      addParkingSlot,
      addRentAgreement,
      addIncomeRecord,
      addCleaningRecord,
      updateCleaningStatus,
      addSecurityRecord,
      addPropertyTaxRecord,
      togglePropertyTaxStatus,
      addVisitorParkingRecord,
      toggleVisitorParkingExit,
      addElectricityRecord,
      toggleElectricityStatus,
      addServiceRequest,
      updateServiceRequestStatus,
      submitPaymentProof,
      reviewPaymentProof,
      createSupportTicket,
      replyToSupportTicket,
      updateSupportTicketStatus,
    }),
    [
      users,
      properties,
      landAssets,
      floors,
      subProperties,
      parkingSlots,
      propertyManagers,
      managerAssignments,
      occupants,
      services,
      getAssignedManagerForProperty,
      getAssignedPropertyIdsForManager,
      getFloorCounts,
      getPropertyCounts,
      addProperty,
      updateProperty,
      addLandAsset,
      updateLandAsset,
      addFloor,
      updateFloor,
      addSubProperty,
      updateSubProperty,
      addPropertyManager,
      updatePropertyManager,
      onboardOccupant,
      attachRentAgreementPdf,
      addParkingSlot,
      addRentAgreement,
      addIncomeRecord,
      addCleaningRecord,
      updateCleaningStatus,
      addSecurityRecord,
      addPropertyTaxRecord,
      togglePropertyTaxStatus,
      addVisitorParkingRecord,
      toggleVisitorParkingExit,
      addElectricityRecord,
      toggleElectricityStatus,
      addServiceRequest,
      updateServiceRequestStatus,
      submitPaymentProof,
      reviewPaymentProof,
      createSupportTicket,
      replyToSupportTicket,
      updateSupportTicketStatus,
    ]
  );

  return <JasujaStoreContext.Provider value={value}>{children}</JasujaStoreContext.Provider>;
}

export function useJasujaStore(): JasujaStoreContextValue {
  const ctx = useContext(JasujaStoreContext);
  if (!ctx) {
    throw new Error('useJasujaStore must be used inside JasujaStoreProvider');
  }
  return ctx;
}
