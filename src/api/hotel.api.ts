import { axiosClient, unwrap } from './axiosClient';
import type { ApiResponse, Room, RoomStatus } from '../types/api.types';

export const hotelApi = {
  listRooms: (status?: RoomStatus): Promise<Room[]> =>
    unwrap(axiosClient.get<ApiResponse<Room[]>>('/hotel/rooms', { params: status ? { status } : {} })),

  updateRoomStatus: (id: string, status: RoomStatus): Promise<Room> =>
    unwrap(axiosClient.patch<ApiResponse<Room>>(`/hotel/rooms/${encodeURIComponent(id)}/status`, { status })),
};
