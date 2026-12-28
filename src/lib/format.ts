import type { CatalogCategory, Department, RoomStatus, TicketStatus } from '../types/api.types';

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

export function formatIDR(value: number): string {
  return idr.format(value);
}

export function formatPrice(value: number): string {
  return value === 0 ? 'Gratis' : formatIDR(value);
}

export function formatDelta(value: number): string {
  if (value === 0) return '';
  return `${value > 0 ? '+' : '-'}${formatIDR(Math.abs(value))}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (diff < 60) return 'baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} mnt lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  return `${Math.floor(diff / 86400)} hari lalu`;
}

export const CATEGORY_LABEL: Record<CatalogCategory, string> = {
  COMPENDIUM: 'Compendium',
  IN_ROOM_DINING: 'In-Room Dining',
  HOUSEKEEPING: 'Housekeeping',
  SPA: 'Spa',
};

/** Slug URL untuk /guest/services/:category */
export const CATEGORY_SLUG: Record<CatalogCategory, string> = {
  COMPENDIUM: 'compendium',
  IN_ROOM_DINING: 'in-room-dining',
  HOUSEKEEPING: 'housekeeping',
  SPA: 'spa',
};

export function categoryFromSlug(slug: string | undefined): CatalogCategory | null {
  const entry = (Object.entries(CATEGORY_SLUG) as [CatalogCategory, string][]).find(([, s]) => s === slug);
  return entry ? entry[0] : null;
}

export const DEPARTMENT_LABEL: Record<Department, string> = {
  HOUSEKEEPING: 'Housekeeping',
  FNB: 'F&B',
  FRONT_OFFICE: 'Front Office',
  SPA: 'Spa',
};

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  PENDING: 'Menunggu',
  IN_PROGRESS: 'Diproses',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  VACANT_CLEAN: 'Kosong Bersih',
  VACANT_DIRTY: 'Kosong Kotor',
  OCCUPIED: 'Terisi',
  OUT_OF_ORDER: 'Rusak',
};
