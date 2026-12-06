import { beforeAll, describe, expect, it } from 'vitest';

type AuthzModule = typeof import('./authz');
let authz: AuthzModule;

beforeAll(async () => {
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
  authz = await import('./authz');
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
});

