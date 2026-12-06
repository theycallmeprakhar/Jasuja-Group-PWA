import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const roleEnum = pgEnum('member_role', ['builder', 'manager', 'tenant', 'staff']);
export const unitTypeEnum = pgEnum('unit_type', ['flat', 'shop']);
export const occupancyEnum = pgEnum('occupancy_status', ['vacant', 'occupied', 'notice']);
export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'approved',
  'rejected',
]);
export const ticketStatusEnum = pgEnum('ticket_status', [
  'open',
  'in_progress',
  'replied',
  'resolved',
  'closed',
]);

// Better Auth core tables. Business roles live in memberships, never in client claims.
export const users = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_user_idx').on(table.userId)],
);

export const accounts = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('account_provider_uidx').on(table.providerId, table.accountId),
    index('account_user_idx').on(table.userId),
  ],
);

export const verifications = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ...timestamps,
});

export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull().default('Pune'),
  timezone: text('timezone').notNull().default('Asia/Kolkata'),
  ...timestamps,
});

export const memberships = pgTable(
  'memberships',
  {
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    role: roleEnum('role').notNull(),
    status: text('status').notNull().default('active'),
    contactNumber: text('contact_number'),
    department: text('department'),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.userId] }),
    index('membership_user_idx').on(table.userId),
  ],
);

export const properties = pgTable(
  'properties',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    propertyType: text('property_type').notNull(),
    address: text('address').notNull(),
    landSizeSqFt: integer('land_size_sq_ft').notNull(),
    totalSizeSqFt: integer('total_size_sq_ft').notNull(),
    parkingAreaSqFt: integer('parking_area_sq_ft').notNull().default(0),
    twoWheelerParkingSpaces: integer('two_wheeler_parking_spaces').notNull().default(0),
    fourWheelerParkingSpaces: integer('four_wheeler_parking_spaces').notNull().default(0),
    style: text('style').notNull().default('slab'),
    imageKey: text('image_key'),
    ...timestamps,
  },
  (table) => [index('properties_org_idx').on(table.organizationId)],
);

export const landAssets = pgTable(
  'land_assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    linkedPropertyId: uuid('linked_property_id').references(() => properties.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    location: text('location').notNull(),
    surveyOrPlotNumber: text('survey_or_plot_number').notNull(),
    totalAreaSqFt: integer('total_area_sq_ft').notNull(),
    ...timestamps,
  },
  (table) => [index('land_assets_org_idx').on(table.organizationId)],
);

export const floors = pgTable(
  'floors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    floorNumber: integer('floor_number').notNull(),
    floorName: text('floor_name').notNull(),
    floorSizeSqFt: integer('floor_size_sq_ft').notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex('floor_property_number_uidx').on(table.propertyId, table.floorNumber)],
);

export const units = pgTable(
  'units',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    floorId: uuid('floor_id').notNull().references(() => floors.id, { onDelete: 'cascade' }),
    unitType: unitTypeEnum('unit_type').notNull(),
    unitNumber: text('unit_number').notNull(),
    carpetAreaSqFt: integer('carpet_area_sq_ft').notNull(),
    builtUpAreaSqFt: integer('built_up_area_sq_ft').notNull(),
    balconyAreaSqFt: integer('balcony_area_sq_ft').notNull().default(0),
    occupancyStatus: occupancyEnum('occupancy_status').notNull().default('vacant'),
    ...timestamps,
  },
  (table) => [uniqueIndex('unit_property_number_uidx').on(table.propertyId, table.unitNumber)],
);

export const propertyAssignments = pgTable(
  'property_assignments',
  {
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.propertyId] })],
);

export const occupancies = pgTable(
  'occupancies',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    unitId: uuid('unit_id').notNull().references(() => units.id, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
    occupantType: text('occupant_type').notNull(),
    displayName: text('display_name').notNull(),
    email: text('email').notNull(),
    contactNumber: text('contact_number').notNull(),
    startDate: timestamp('start_date', { withTimezone: true }),
    endDate: timestamp('end_date', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index('occupancies_unit_idx').on(table.unitId), index('occupancies_user_idx').on(table.userId)],
);

export const leases = pgTable('leases', {
  id: uuid('id').defaultRandom().primaryKey(),
  occupancyId: uuid('occupancy_id').notNull().references(() => occupancies.id, { onDelete: 'cascade' }),
  monthlyRentPaise: integer('monthly_rent_paise').notNull(),
  securityDepositPaise: integer('security_deposit_paise').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  status: text('status').notNull().default('draft'),
  currentDocumentId: uuid('current_document_id'),
  ...timestamps,
});

export const serviceRecords = pgTable(
  'service_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    unitId: uuid('unit_id').references(() => units.id, { onDelete: 'set null' }),
    module: text('module').notNull(),
    status: text('status').notNull(),
    title: text('title').notNull(),
    amountPaise: integer('amount_paise'),
    effectiveAt: timestamp('effective_at', { withTimezone: true }).notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (table) => [index('service_records_scope_idx').on(table.organizationId, table.propertyId, table.module)],
);

export const paymentSubmissions = pgTable(
  'payment_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    unitId: uuid('unit_id').references(() => units.id, { onDelete: 'set null' }),
    submittedByUserId: text('submitted_by_user_id').notNull().references(() => users.id),
    reviewedByUserId: text('reviewed_by_user_id').references(() => users.id),
    billType: text('bill_type').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    paymentMode: text('payment_mode').notNull(),
    transactionId: text('transaction_id').notNull(),
    proofDocumentId: uuid('proof_document_id'),
    status: paymentStatusEnum('status').notNull().default('pending'),
    rejectionReason: text('rejection_reason'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('payment_transaction_uidx').on(table.organizationId, table.transactionId),
    index('payment_status_idx').on(table.organizationId, table.status),
  ],
);

export const ledgerEntries = pgTable(
  'ledger_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id),
    paymentSubmissionId: uuid('payment_submission_id').references(() => paymentSubmissions.id),
    accountCode: text('account_code').notNull(),
    direction: text('direction').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    description: text('description').notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).defaultNow().notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
  },
  (table) => [uniqueIndex('ledger_idempotency_uidx').on(table.organizationId, table.idempotencyKey)],
);

export const tickets = pgTable(
  'tickets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }),
    unitId: uuid('unit_id').references(() => units.id, { onDelete: 'set null' }),
    raisedByUserId: text('raised_by_user_id').notNull().references(() => users.id),
    assignedToUserId: text('assigned_to_user_id').references(() => users.id),
    category: text('category').notNull(),
    subject: text('subject').notNull(),
    priority: text('priority').notNull().default('normal'),
    status: ticketStatusEnum('status').notNull().default('open'),
    ...timestamps,
  },
  (table) => [index('tickets_scope_idx').on(table.organizationId, table.propertyId, table.status)],
);

export const ticketMessages = pgTable(
  'ticket_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ticketId: uuid('ticket_id').notNull().references(() => tickets.id, { onDelete: 'cascade' }),
    senderUserId: text('sender_user_id').notNull().references(() => users.id),
    body: text('body').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('ticket_messages_ticket_idx').on(table.ticketId)],
);

export const documents = pgTable(
  'documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    uploadedByUserId: text('uploaded_by_user_id').notNull().references(() => users.id),
    blobPath: text('blob_path').notNull().unique(),
    fileName: text('file_name').notNull(),
    contentType: text('content_type').notNull(),
    byteSize: integer('byte_size').notNull(),
    purpose: text('purpose').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('documents_org_idx').on(table.organizationId)],
);

export const notificationEvents = pgTable(
  'notification_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
    recipientUserId: text('recipient_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    channel: text('channel').notNull(),
    template: text('template').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: text('status').notNull().default('pending'),
    idempotencyKey: text('idempotency_key').notNull(),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }).defaultNow().notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [uniqueIndex('notification_idempotency_uidx').on(table.organizationId, table.idempotencyKey)],
);

export const building3dConfigs = pgTable('building_3d_configs', {
  id: uuid('id').defaultRandom().primaryKey(),
  propertyId: uuid('property_id').notNull().references(() => properties.id, { onDelete: 'cascade' }).unique(),
  config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
  ...timestamps,
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id').notNull().references(() => organizations.id),
    actorUserId: text('actor_user_id').references(() => users.id),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    requestId: text('request_id').notNull(),
    ipAddress: text('ip_address'),
    before: jsonb('before').$type<Record<string, unknown> | null>(),
    after: jsonb('after').$type<Record<string, unknown> | null>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('audit_scope_idx').on(table.organizationId, table.createdAt)],
);

export const idempotencyKeys = pgTable('idempotency_keys', {
  organizationId: uuid('organization_id').notNull().references(() => organizations.id, { onDelete: 'cascade' }),
  key: text('key').notNull(),
  operation: text('operation').notNull(),
  response: jsonb('response').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.organizationId, table.key] })]);

