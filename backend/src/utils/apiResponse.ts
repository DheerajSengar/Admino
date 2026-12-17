import type { Response } from 'express';
import type { ApiPaginatedResponse, ApiSuccessResponse, PaginationMeta } from '../types/api.js';

export function sendSuccess<TData>(
  res: Response,
  data: TData,
  statusCode = 200,
): Response<ApiSuccessResponse<TData>> {
  return res.status(statusCode).json({
    success: true,
    data,
    requestId: res.req.requestId,
  });
}

export function sendPaginated<TItem>(
  res: Response,
  data: TItem[],
  pagination: Omit<PaginationMeta, 'totalPages'>,
  statusCode = 200,
): Response<ApiPaginatedResponse<TItem>> {
  const totalPages = Math.max(1, Math.ceil(pagination.total / pagination.pageSize));
  return res.status(statusCode).json({
    success: true,
    data,
    meta: {
      ...pagination,
      totalPages,
    },
    requestId: res.req.requestId,
  });
}
