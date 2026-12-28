import { axiosClient, unwrap } from './axiosClient';
import type {
  ApiResponse,
  CatalogCategory,
  CatalogItem,
  CatalogItemInput,
  CatalogItemPatch,
} from '../types/api.types';

export const catalogApi = {
  list: (category?: CatalogCategory): Promise<CatalogItem[]> =>
    unwrap(axiosClient.get<ApiResponse<CatalogItem[]>>('/catalog', { params: category ? { category } : {} })),

  create: (payload: CatalogItemInput): Promise<CatalogItem> =>
    unwrap(axiosClient.post<ApiResponse<CatalogItem>>('/catalog', payload)),

  update: (id: string, payload: CatalogItemPatch): Promise<CatalogItem> =>
    unwrap(axiosClient.patch<ApiResponse<CatalogItem>>(`/catalog/${encodeURIComponent(id)}`, payload)),

  remove: (id: string): Promise<null> =>
    unwrap(axiosClient.delete<ApiResponse<null>>(`/catalog/${encodeURIComponent(id)}`)),
};
