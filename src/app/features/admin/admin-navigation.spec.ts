import { AuthUser } from '../../core/auth/services/auth.service';
import { isAdminPermission, permissionsForUser } from './admin-navigation';

describe('admin permissions', () => {
  const baseUser: AuthUser = {
    id: 'u1',
    email: 'editor@example.com',
    name: 'Editor',
    role: 'EDITOR'
  };

  it('falls back to the role matrix when no explicit permissions are provided', () => {
    const permissions = permissionsForUser(baseUser);

    expect(permissions).toContain('events');
    expect(permissions).toContain('media');
    expect(permissions).not.toContain('users');
  });

  it('uses explicit backend permissions when present', () => {
    const permissions = permissionsForUser({ ...baseUser, permissions: ['events', 'unknown-permission'] });

    expect(permissions).toEqual(['events']);
  });

  it('accepts an empty explicit permission list', () => {
    expect(permissionsForUser({ ...baseUser, permissions: [] })).toEqual([]);
  });

  it('returns no permission for a null user', () => {
    expect(permissionsForUser(null)).toEqual([]);
  });

  it('recognises known permission keys only', () => {
    expect(isAdminPermission('dashboard')).toBeTrue();
    expect(isAdminPermission('root')).toBeFalse();
  });
});
