import { axiosClient, unwrap } from './axiosClient';
import type {
  ApiResponse,
  GuestLoginResponse,
  GuestQrRequest,
  StaffLoginRequest,
  StaffLoginResponse,
} from '../types/api.types';

export const authApi = {
  guestQr: (payload: GuestQrRequest): Promise<GuestLoginResponse> =>
    unwrap(axiosClient.post<ApiResponse<GuestLoginResponse>>('/auth/guest-qr', payload)),

  staffLogin: (payload: StaffLoginRequest): Promise<StaffLoginResponse> =>
    unwrap(axiosClient.post<ApiResponse<StaffLoginResponse>>('/auth/staff-login', payload)),
};
