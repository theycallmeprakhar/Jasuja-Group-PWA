import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const dbState = vi.hoisted(() => ({
  selectQueue: [] as unknown[][],
  updates: [] as unknown[],
  inserts: [] as unknown[],
}));

vi.mock('./db/index.js', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => dbState.selectQueue.shift() ?? [],
        }),
      }),
    }),
    update: () => ({
      set: (values: unknown) => ({
        where: async () => {
          dbState.updates.push(values);
        },
      }),
    }),
    insert: () => ({
      values: (values: unknown) => ({
        onConflictDoNothing: async () => {
          dbState.inserts.push(values);
        },
      }),
    }),
  },
}));

type AuthzModule = typeof import('./authz');
let authz: AuthzModule;

beforeAll(async () => {
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  authz = await import('./authz');
});

beforeEach(() => {
  dbState.selectQueue = [];
  dbState.updates = [];
  dbState.inserts = [];
});

describe('role authorization', () => {
  const builder = { userId: 'user-1', organizationId: '00000000-0000-0000-0000-000000000001', role: 'builder' as const };
  const tenant = { ...builder, role: 'tenant' as const };

  it('allows an explicitly permitted role', () => {
    expect(() => authz.requireRole(builder, ['builder'])).not.toThrow();
  });

  it('denies a role that is not in the policy', () => {
    expect(() => authz.requireRole(tenant, ['builder', 'manager'])).toThrow(authz.AuthorizationError);
  });

  it('activates tenant membership when a signed-up user matches a pending occupancy email', async () => {
    dbState.selectQueue = [
      [{ userId: 'user-tenant', organizationId: 'org-1', role: 'tenant' }],
      [{ id: 'user-tenant', email: 'tenant@example.com' }],
    ];
    await expect(authz.getActor('user-tenant')).resolves.toEqual({
      userId: 'user-tenant',
      organizationId: 'org-1',
      role: 'tenant',
    });

    dbState.selectQueue = [
      [],
      [{ id: 'user-tenant', email: 'ShopKeeper@Example.com' }],
      [{ organizationId: 'org-1', contactNumber: '+91 98230 11111' }],
    ];

    const actor = await authz.getActor('user-tenant');

    expect(actor).toEqual({
      userId: 'user-tenant',
      organizationId: 'org-1',
      role: 'tenant',
    });
    expect(dbState.updates).toHaveLength(1);
    expect(dbState.inserts).toEqual([
      {
        organizationId: 'org-1',
        userId: 'user-tenant',
        role: 'tenant',
        contactNumber: '+91 98230 11111',
        status: 'active',
      },
    ]);
  });

  it('never assigns tenant role to the Builder Super Admin email and restores builder role if demoted', async () => {
    dbState.selectQueue = [
      [{ userId: 'user-builder', organizationId: 'org-1', role: 'tenant' }],
      [{ id: 'user-builder', email: 'simgaoptimaind@gmail.com' }],
    ];

    const restored = await authz.getActor('user-builder');
    expect(restored).toEqual({
      userId: 'user-builder',
      organizationId: 'org-1',
      role: 'builder',
    });
    expect(dbState.updates).toHaveLength(1);

    dbState.updates = [];
    dbState.selectQueue = [
      [],
      [{ id: 'user-builder', email: 'simgaoptimaind@gmail.com' }],
    ];
    await expect(authz.getActor('user-builder')).rejects.toThrow(authz.AuthorizationError);
    expect(dbState.inserts).toEqual([]);
  });

  it('rejects a user who has neither membership nor a matching occupancy', async () => {
    dbState.selectQueue = [
      [],
      [{ id: 'user-unlinked', email: 'unlinked@example.com' }],
      [],
    ];

    await expect(authz.getActor('user-unlinked')).rejects.toThrow(authz.AuthorizationError);
  });

  it('checks occupancies for tenant property access', async () => {
    dbState.selectQueue = [[{ propertyId: 'prop-1' }]];
    await expect(authz.requirePropertyAccess(tenant, 'prop-1')).resolves.toBeUndefined();

    dbState.selectQueue = [[]];
    await expect(authz.requirePropertyAccess(tenant, 'prop-2')).rejects.toThrow(authz.AuthorizationError);
  });
});
