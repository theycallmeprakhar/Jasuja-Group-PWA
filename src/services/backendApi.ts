import type { Role, UserRecord } from '../mock/types';

type ApiErrorBody = { error?: string };

export type BackendActor = {
  userId: string;
  organizationId: string;
  role: Role;
};

export type PendingUserRecord = {
  userId: string;
  name: string;
  email: string;
  createdAt: string;
};

export type PortfolioResponse = {
  actor: BackendActor;
  properties: Array<{
    id: string; organizationId: string; name: string; propertyType: string; address: string;
    landSizeSqFt: number; totalSizeSqFt: number; parkingAreaSqFt: number;
    twoWheelerParkingSpaces: number; fourWheelerParkingSpaces: number; style: string;
    imageKey: string | null; createdAt: string;
  }>;
  landAssets: Array<{
    id: string; organizationId: string; linkedPropertyId: string | null; name: string;
    location: string; surveyOrPlotNumber: string; totalAreaSqFt: number; createdAt: string;
  }>;
  floors: Array<{
    id: string; propertyId: string; floorNumber: number; floorName: string;
    floorSizeSqFt: number;
  }>;
  units: Array<{
    id: string; propertyId: string; floorId: string; unitType: 'flat' | 'shop'; unitNumber: string;
    carpetAreaSqFt: number; builtUpAreaSqFt: number; balconyAreaSqFt: number;
    occupancyStatus: 'vacant' | 'occupied' | 'notice';
  }>;
  services: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  tickets: Array<Record<string, unknown>>;
  ticketMessages: Array<Record<string, unknown>>;
  members: Array<Record<string, unknown>>;
  pendingUsers?: PendingUserRecord[];
  assignments: Array<Record<string, unknown>>;
  occupancies: Array<Record<string, unknown>>;
  leases: Array<Record<string, unknown>>;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  const body = (await response.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body;
}

export function getPortfolio() {
  return request<PortfolioResponse>('/api/v1/portfolio');
}

export type PropertyPayload = {
  name: string; propertyType: 'residential' | 'commercial' | 'mixed-use'; address: string;
  landSizeSqFt: number; totalSizeSqFt: number;
  twoWheelerParkingSpaces: number; fourWheelerParkingSpaces: number;
  style: 'slab' | 'podium_tower' | 'stepped'; imageKey?: string;
};

export type FloorPayload = {
  propertyId: string; floorNumber: number; floorName: string; floorSizeSqFt: number;
};

export type UnitPayload = {
  propertyId: string; floorId: string; unitType: 'flat' | 'shop'; unitNumber: string;
  carpetAreaSqFt: number; builtUpAreaSqFt: number; balconyAreaSqFt: number;
  occupancyStatus: 'vacant' | 'occupied' | 'notice';
};

export type LandPayload = {
  name: string; location: string; surveyOrPlotNumber: string; totalAreaSqFt: number;
  linkedPropertyId: string | null;
};

export type ServiceRecordPayload = {
  propertyId: string;
  unitId?: string | null;
  module: 'rent-agreement' | 'income' | 'cleaning' | 'security' | 'parking' | 'property-tax' | 'visitor-parking' | 'electricity' | 'service-request';
  status: string;
  title: string;
  amountPaise?: number | null;
  effectiveAt: string;
  data: Record<string, unknown>;
};

export const createProperty = (input: PropertyPayload) => request<PortfolioResponse['properties'][number]>('/api/v1/properties', { method: 'POST', body: JSON.stringify(input) });
export const updateProperty = (id: string, input: PropertyPayload) => request<PortfolioResponse['properties'][number]>(`/api/v1/properties/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const createFloor = (input: FloorPayload) => request<PortfolioResponse['floors'][number]>('/api/v1/floors', { method: 'POST', body: JSON.stringify(input) });
export const updateFloor = (id: string, input: FloorPayload) => request<PortfolioResponse['floors'][number]>(`/api/v1/floors/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const createUnit = (input: UnitPayload) => request<PortfolioResponse['units'][number]>('/api/v1/units', { method: 'POST', body: JSON.stringify(input) });
export const updateUnit = (id: string, input: UnitPayload) => request<PortfolioResponse['units'][number]>(`/api/v1/units/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const createLandAsset = (input: LandPayload) => request<PortfolioResponse['landAssets'][number]>('/api/v1/land-assets', { method: 'POST', body: JSON.stringify(input) });
export const updateLandAsset = (id: string, input: LandPayload) => request<PortfolioResponse['landAssets'][number]>(`/api/v1/land-assets/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const createServiceRecord = (input: ServiceRecordPayload) => request<Record<string, unknown>>('/api/v1/service-records', { method: 'POST', body: JSON.stringify(input) });
export const updateServiceRecord = (id: string, input: ServiceRecordPayload) => request<Record<string, unknown>>(`/api/v1/service-records/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const submitPayment = (input: { propertyId: string; unitId?: string | null; billType: 'electricity' | 'property-tax' | 'rent'; amountPaise: number; paymentMode: 'UPI' | 'NEFT / IMPS' | 'Bank Transfer' | 'Cheque'; transactionId: string; proofDocumentId?: string | null }) => request<Record<string, unknown>>('/api/v1/payments', { method: 'POST', body: JSON.stringify(input) });
export const reviewPayment = (id: string, decision: 'approve' | 'reject', rejectionReason?: string) => request<Record<string, unknown>>(`/api/v1/payments/${id}/${decision}`, { method: 'POST', headers: decision === 'approve' ? { 'Idempotency-Key': crypto.randomUUID() } : undefined, body: JSON.stringify({ rejectionReason }) });
export const createTicket = (input: { propertyId: string; unitId?: string | null; category: string; subject: string; priority: 'normal' | 'urgent'; message: string }) => request<Record<string, unknown>>('/api/v1/tickets', { method: 'POST', body: JSON.stringify(input) });
export const replyToTicket = (id: string, body: string) => request<Record<string, unknown>>(`/api/v1/tickets/${id}/messages`, { method: 'POST', body: JSON.stringify({ body }) });
export const setTicketStatus = (id: string, status: string) => request<Record<string, unknown>>(`/api/v1/tickets/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const saveManager = (input: { name?: string; email: string; contactNumber: string; propertyIds: string[]; password?: string }) => request<Record<string, unknown>>('/api/v1/managers', { method: 'POST', body: JSON.stringify(input) });
export const createOccupancy = (input: { propertyId: string; unitId: string; occupantType: 'tenant' | 'shopkeeper'; displayName: string; email: string; contactNumber: string; monthlyRentPaise: number; securityDepositPaise: number; startsAt: string; endsAt: string }) => request<Record<string, unknown>>('/api/v1/occupancies', { method: 'POST', body: JSON.stringify(input) });

export function bootstrapOrganization(input: { organizationName: string; city: string }) {
  return request<{ organizationId: string; builderUserId: string }>('/api/bootstrap', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function actorToUser(
  actor: BackendActor,
  identity: { name: string; email: string },
  portfolio?: PortfolioResponse,
): UserRecord {
  const roleTitles: Record<Role, UserRecord['roleTitle']> = {
    builder: 'Builder — Super Admin',
    manager: 'Property Manager — Admin',
    tenant: 'Tenant — Resident',
    staff: 'Operations Staff — Facility & Security',
  };
  const occupancy = portfolio?.occupancies.find((item) => String(item.userId) === actor.userId);
  return {
    id: actor.userId,
    organizationId: actor.organizationId,
    role: actor.role,
    roleTitle: roleTitles[actor.role],
    displayName: identity.name,
    email: identity.email,
    contactNumber: '',
    ...(actor.role === 'manager' ? { managerId: actor.userId } : {}),
    ...(actor.role === 'tenant' && occupancy ? {
      occupantId: String(occupancy.id),
      occupantType: String(occupancy.occupantType) as 'tenant' | 'shopkeeper',
      tenantPropertyId: String(occupancy.propertyId),
      tenantUnitId: String(occupancy.unitId),
    } : {}),
  };
}


