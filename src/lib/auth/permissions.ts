import type { Permission } from '@/types/enums';

export function hasPermission(
  userPermissions: readonly string[],
  required: Permission
): boolean {
  if (userPermissions.includes('*')) return true;
  return userPermissions.includes(required);
}

export function hasAnyPermission(
  userPermissions: readonly string[],
  required: readonly Permission[]
): boolean {
  if (userPermissions.includes('*')) return true;
  return required.some((perm) => userPermissions.includes(perm));
}
