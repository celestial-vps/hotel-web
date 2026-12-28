// Tipe ini harus sinkron dengan DTO di node-hotel/src/modules/**/(dto|*.dto).ts

export const STAFF_ROLES = ['SUPER_ADMIN', 'HOTEL_ADMIN', 'STAFF'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type Role = StaffRole | 'GUEST';

export const DEPARTMENTS = ['HOUSEKEEPING', 'FNB', 'FRONT_OFFICE', 'SPA'] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const CATALOG_CATEGORIES = ['COMPENDIUM', 'IN_ROOM_DINING', 'HOUSEKEEPING', 'SPA'] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

export const ROOM_STATUSES = ['VACANT_CLEAN', 'VACANT_DIRTY', 'OCCUPIED', 'OUT_OF_ORDER'] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const TICKET_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type VariantType = 'SINGLE' | 'MULTI';

// ---------- Envelope ----------
export interface FieldError {
  field: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  errors: FieldError[] | null;
}

// ---------- Entities ----------
export interface Hotel {
  id: string;
  name: string;
  slug: string;
  address: string;
  wifi: { ssid: string; password: string };
}

export interface Room {
  id: string;
  hotelId: string;
  roomNumber: string;
  floor: number;
  status: RoomStatus;
  updatedAt: string;
}

export interface GuestSession {
  id: string;
  hotelId: string;
  roomId: string;
  guestName: string;
  checkInAt: string;
  checkOutAt: string;
  isActive: boolean;
}

export interface StaffUser {
  id: string;
  hotelId: string;
  name: string;
  email: string;
  role: StaffRole;
  department: Department | null;
}

export interface VariantOption {
  label: string;
  priceDelta: number;
}

export interface Variant {
  name: string;
  type: VariantType;
  required: boolean;
  options: VariantOption[];
}

export interface CustomAttribute {
  key: string;
  value: string;
}

export interface CatalogItem {
  id: string;
  hotelId: string;
  category: CatalogCategory;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  isAvailable: boolean;
  variants: Variant[];
  customAttributes: CustomAttribute[];
  createdAt: string;
  updatedAt: string;
}

export interface TicketItem {
  catalogItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  selectedVariants: { variantName: string; optionLabel: string; priceDelta: number }[];
  subtotal: number;
}

export interface TicketMessage {
  id: string;
  senderRole: 'GUEST' | 'STAFF';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  hotelId: string;
  roomId: string;
  roomNumber: string;
  guestSessionId: string;
  guestName: string;
  category: CatalogCategory;
  department: Department;
  items: TicketItem[];
  totalAmount: number;
  notes: string;
  status: TicketStatus;
  assignedTo: string | null;
  messages: TicketMessage[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------- Auth ----------
export interface GuestQrRequest {
  qrStaticToken: string;
}

export interface GuestLoginResponse {
  token: string;
  session: GuestSession;
  room: Room;
  hotel: Hotel;
}

export interface StaffLoginRequest {
  hotelSlug: string;
  email: string;
  password: string;
}

export interface StaffLoginResponse {
  token: string;
  user: StaffUser;
  hotel: Hotel;
}

// ---------- Catalog ----------
export interface CatalogItemInput {
  category: CatalogCategory;
  name: string;
  description?: string;
  basePrice?: number;
  imageUrl?: string;
  isAvailable?: boolean;
  variants?: Variant[];
  customAttributes?: CustomAttribute[];
}

export type CatalogItemPatch = Partial<CatalogItemInput>;

// ---------- Requests ----------
export interface CreateRequestItem {
  catalogItemId: string;
  quantity: number;
  selectedVariants: { variantName: string; optionLabels: string[] }[];
}

export interface CreateRequestPayload {
  category: CatalogCategory;
  items: CreateRequestItem[];
  notes?: string;
}

export interface ListRequestsParams {
  status?: TicketStatus;
  department?: Department;
  limit?: number;
}

// ---------- Socket.io (server -> client) ----------
export interface ServerToClientEvents {
  'ticket:created': (ticket: Ticket) => void;
  'ticket:updated': (ticket: Ticket) => void;
}

export type ClientToServerEvents = Record<string, never>;
