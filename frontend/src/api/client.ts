import type {
  ConstellationDetailType,
  Location,
  ObserveRequest,
  ObserveResponse,
} from '../types/api';

const BASE_URL =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:8000';

export class ApiError extends Error {
  status: number;
  detail?: string;
  constructor(status: number, detail?: string) {
    super(detail ?? `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, init);
  if (!response.ok) {
    let detail: string | undefined;
    try {
      const body = (await response.json()) as { detail?: string };
      detail = body.detail;
    } catch {
      /* ignore — response wasn't JSON */
    }
    throw new ApiError(response.status, detail);
  }
  return (await response.json()) as T;
}

export const apiClient = {
  observe(req: ObserveRequest): Promise<ObserveResponse> {
    return request<ObserveResponse>('/api/observe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
  },
  listLocations(): Promise<Location[]> {
    return request<Location[]>('/api/locations');
  },
  getConstellation(code: string): Promise<ConstellationDetailType> {
    return request<ConstellationDetailType>(
      `/api/constellations/${encodeURIComponent(code)}`,
    );
  },
};

export const ERROR_MESSAGES = {
  NETWORK: '관측 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
  VALIDATION: '입력 값을 다시 확인해 주세요.',
  NOT_FOUND_CONSTELLATION: '별자리 정보를 찾을 수 없습니다.',
};

export function mapErrorToMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 422) return ERROR_MESSAGES.VALIDATION;
    if (err.status === 404) return ERROR_MESSAGES.NOT_FOUND_CONSTELLATION;
  }
  return ERROR_MESSAGES.NETWORK;
}
