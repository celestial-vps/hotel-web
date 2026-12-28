import { axiosClient, unwrap } from './axiosClient';
import type {
  ApiResponse,
  CreateRequestPayload,
  ListRequestsParams,
  Ticket,
  TicketStatus,
} from '../types/api.types';

export const requestApi = {
  list: (params: ListRequestsParams = {}): Promise<Ticket[]> =>
    unwrap(axiosClient.get<ApiResponse<Ticket[]>>('/requests', { params })),

  detail: (id: string): Promise<Ticket> =>
    unwrap(axiosClient.get<ApiResponse<Ticket>>(`/requests/${encodeURIComponent(id)}`)),

  create: (payload: CreateRequestPayload): Promise<Ticket> =>
    unwrap(axiosClient.post<ApiResponse<Ticket>>('/requests', payload)),

  updateStatus: (id: string, status: TicketStatus): Promise<Ticket> =>
    unwrap(axiosClient.patch<ApiResponse<Ticket>>(`/requests/${encodeURIComponent(id)}/status`, { status })),

  /** Khusus tamu, hanya untuk tiket PENDING. */
  cancel: (id: string): Promise<Ticket> =>
    unwrap(axiosClient.post<ApiResponse<Ticket>>(`/requests/${encodeURIComponent(id)}/cancel`)),

  sendMessage: (id: string, text: string): Promise<Ticket> =>
    unwrap(axiosClient.post<ApiResponse<Ticket>>(`/requests/${encodeURIComponent(id)}/chat`, { text })),
};
