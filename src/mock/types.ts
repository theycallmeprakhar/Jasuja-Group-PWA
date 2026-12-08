// Centralized domain contract types for Jasuja Group — Phase 1.
// Pure frontend mock entities structured for seamless future backend API replacement.

export type Role = 'builder' | 'manager' | 'tenant' | 'staff';
export type OccupantType = 'tenant' | 'shopkeeper';

export type Organization = {
  id: string;
  name: string;
  city: string;
  timezone: string;
  defaultAreaUnit: 'sq. ft.';
};

export type UserRecord = {
  id: string;
  organizationId: string;
  role: Role;
  roleTitle:
    | 'Builder — Super Admin'
    | 'Property Manager — Admin'
    | 'Tenant — Resident'
    | 'Shopkeeper — Commercial Lessee'
    | 'Operations Staff — Facility & Security';
  displayName: string;
  email: string;
  contactNumber: string;
  managerId?: string;
  occupantId?: string;
  occupantType?: OccupantType;
  tenantUnitId?: string;
  tenantPropertyId?: string;
  staffPropertyIds?: string[];
  staffDepartment?: 'Housekeeping & Facility' | 'Security Operations';
};

export type OccupantRecord = {
  id: string;
  organizationId: string;
  occupantType: OccupantType;
  displayName: string;
  email: string;
  contactNumber: string;
  propertyId: string;
  subPropertyId: string;
  agreementId: string | null;
  createdAt: string;
};

export type PropertyType = 'residential' | 'commercial' | 'mixed-use';

export type BuildingStyle = 'slab' | 'podium_tower' | 'stepped';
export type UnitOccupancy = 'occupied' | 'vacant' | 'notice';
export type UnitAlertBadge = 'rent_overdue' | 'agreement_expiring' | 'critical_ticket';

export type PropertyRecord = {
  id: string;
  organizationId: string;
  name: string;
  type: PropertyType;
  address: string;
  linkedLandId: string | null;
  landSizeSqFt: number;
  totalSizeSqFt: number;
  numberOfFloors: number;
  twoWheelerParkingSpaces: number;
  fourWheelerParkingSpaces: number;
  style: BuildingStyle;
  imageKey: string;
  aboutProject?: string;
  amenities?: string[];
  googleMapsUrl?: string;
  createdAt: string;
};

export type LandAssetRecord = {
  id: string;
  organizationId: string;
  name: string;
  location: string;
  surveyOrPlotNumber: string;
  totalAreaSqFt: number;
  linkedPropertyId: string | null;
  saleStatus?: 'Available' | 'Sold';
  assignedSalesEmployeeId?: string | null;
  buyerName?: string;
  salePrice?: number;
  saleDate?: string;
  createdAt: string;
};

export type SalesEmployeeRecord = {
  id: string;
  name: string;
  email: string;
  contactNumber: string;
  createdAt: string;
};

export type FloorRecord = {
  id: string;
  propertyId: string;
  floorNumber: number;
  floorName: string;
  floorSizeSqFt: number;
};

export type SubPropertyType = 'flat' | 'shop';

export type SubPropertyRecord = {
  id: string;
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
};

export type ParkingSlotRecord = {
  id: string;
  propertyId: string;
  slotCode: string;
  zone: 'Basement' | 'Stilt' | 'Open';
  vehicleType: '4-Wheeler' | '2-Wheeler' | 'EV Bay';
  areaSqFt: number;
  allocatedSubPropertyId: string | null;
};

export type PropertyManagerRecord = {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  contactNumber: string;
  createdAt: string;
};

export type ManagerPropertyAssignment = {
  managerId: string;
  propertyId: string;
  assignedAt: string;
};

// -----------------------------------------------------------------------------
// Eight Approved Property Service Modules (Section 11)
// -----------------------------------------------------------------------------

export type ServiceModuleKey =
  | 'rent-agreement'
  | 'income'
  | 'cleaning'
  | 'security'
  | 'parking'
  | 'property-tax'
  | 'visitor-parking'
  | 'electricity';

export type RentAgreementRecord = {
  id: string;
  propertyId: string;
  subPropertyId: string;
  occupantName: string;
  monthlyRent: number;
  securityDeposit: number;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Expiring Soon' | 'Draft';
  agreementPdfName?: string;
  agreementPdfSizeKb?: number;
  agreementPdfUrl?: string;
};

export type IncomeCategory = 'rental' | 'sale';

export type IncomeRecord = {
  id: string;
  propertyId: string;
  subPropertyId: string | null;
  category: IncomeCategory;
  title: string;
  amount: number;
  recordedDate: string;
  referenceCode: string;
  status: 'Received' | 'Scheduled';
};

export type CleaningRecord = {
  id: string;
  propertyId: string;
  zone: string;
  schedule: 'Daily' | 'Weekly' | 'Deep Clean';
  teamOrVendor: string;
  lastServicedDate: string;
  status: 'Completed' | 'Scheduled' | 'In Progress';
};

export type SecurityRecord = {
  id: string;
  propertyId: string;
  postName: string;
  agencyName: string;
  shift: 'Morning (6 AM–2 PM)' | 'Evening (2 PM–10 PM)' | 'Night (10 PM–6 AM)';
  guardsOnDuty: number;
  status: 'Active' | 'Standby';
};

export type PropertyTaxRecord = {
  id: string;
  propertyId: string;
  subPropertyId?: string | null;
  assessmentYear: string;
  municipalAccountNo: string;
  assessedAmount: number;
  dueDate: string;
  status: 'Paid' | 'Pending' | 'Pending Verification';
};

export type VisitorParkingRecord = {
  id: string;
  propertyId: string;
  subPropertyId: string | null;
  visitorName: string;
  vehicleNumber: string;
  visitorBayCode: string;
  checkInTime: string;
  allocatedBy?: string;
  status: 'Parked' | 'Exited';
};

export type ElectricityRecord = {
  id: string;
  propertyId: string;
  subPropertyId: string | null;
  scope: 'Property' | 'Unit';
  meterNumber: string;
  billingMonth: string;
  unitsConsumedKwh: number;
  amount: number;
  status: 'Paid' | 'Due' | 'Pending Verification';
};

export type PaymentBillType = 'electricity' | 'property-tax' | 'rent';
export type PaymentMode = 'UPI' | 'NEFT / IMPS' | 'Bank Transfer' | 'Cheque';
export type PaymentVerificationStatus = 'Pending Verification' | 'Approved' | 'Rejected';

export type PaymentProofRecord = {
  id: string;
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
  status: PaymentVerificationStatus;
  submittedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
};

export type ServiceRequestRecord = {
  id: string;
  propertyId: string;
  subPropertyId: string;
  requestedBy: string;
  category: 'Cleaning' | 'Electricity' | 'Parking' | 'Security';
  summary: string;
  priority: 'Normal' | 'Urgent';
  createdAt: string;
  status: 'Open' | 'In Progress' | 'Resolved';
};

export type SupportTicketCategory =
  | 'Billing & Payment'
  | 'Rent Agreement'
  | 'Maintenance & Facility'
  | 'Visitor Parking'
  | 'General Query';

export type SupportTicketStatus = 'Open' | 'Replied' | 'Resolved';

export type SupportTicketMessage = {
  id: string;
  senderUserId: string;
  senderName: string;
  senderRole: Role;
  body: string;
  sentAt: string;
};

export type SupportTicketRecord = {
  id: string;
  propertyId: string;
  subPropertyId: string;
  raisedByUserId: string;
  raisedByName: string;
  occupantType: OccupantType;
  subject: string;
  category: SupportTicketCategory;
  priority: 'Normal' | 'Urgent';
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
  messages: SupportTicketMessage[];
};

export type PropertyServicesDataset = {
  rentAgreements: RentAgreementRecord[];
  incomeRecords: IncomeRecord[];
  cleaningRecords: CleaningRecord[];
  securityRecords: SecurityRecord[];
  propertyTaxRecords: PropertyTaxRecord[];
  visitorParkingRecords: VisitorParkingRecord[];
  electricityRecords: ElectricityRecord[];
  serviceRequests: ServiceRequestRecord[];
  paymentProofs: PaymentProofRecord[];
  supportTickets: SupportTicketRecord[];
};

// -----------------------------------------------------------------------------
// 3D Visualization Bridge Types (Derived strictly from centralized store)
// -----------------------------------------------------------------------------

export type BuildingUnitNode = {
  unitId: string;
  label: string;
  meshKey: string;
  occupancy: UnitOccupancy;
  alertBadges: UnitAlertBadge[];
};

export type BuildingFloorNode = {
  floorId: string;
  order: number;
  floorLabel: string;
  units: BuildingUnitNode[];
};

export type BuildingScene = {
  buildingId: string;
  buildingName: string;
  style: BuildingStyle;
  floors: BuildingFloorNode[];
};

// -----------------------------------------------------------------------------
// Workspace Navigation & Breadcrumb Types
// -----------------------------------------------------------------------------

export type WorkspaceScreen =
  | 'dashboard'
  | 'properties'
  | 'property-detail'
  | 'floor-detail'
  | 'land-registration'
  | 'flat-registration'
  | 'shop-registration'
  | 'property-managers'
  | 'tenants-shopkeepers'
  | 'payment-verifications'
  | 'support-tickets'
  | 'service-rent-agreement'
  | 'service-income'
  | 'service-cleaning'
  | 'service-security'
  | 'service-parking'
  | 'service-property-tax'
  | 'service-visitor-parking'
  | 'service-electricity';
