import type { Department, StaffUser } from '../types/api.types';

/** Sama dengan aturan backend (request.service.canActOnTicket). */
export function canActOnTicket(user: StaffUser, department: Department): boolean {
  return user.role !== 'STAFF' || user.department === null || user.department === department;
}

export function isAdmin(user: StaffUser): boolean {
  return user.role === 'HOTEL_ADMIN' || user.role === 'SUPER_ADMIN';
}
