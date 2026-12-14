import axios, {
  isAxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
} from "axios";
import type { ApiResponse } from "@langbloom/contracts";
import { ApiError } from "./api-error.ts";

export interface ApiClientOptions {
  baseURL: string;
  // Each platform supplies the current Supabase access token (or null when signed out).
  getAccessToken: () => Promise<string | null> | string | null;
}

export function createApiClient(options: ApiClientOptions) {
  const http = axios.create({ baseURL: options.baseURL });

  http.interceptors.request.use(async (config) => {
    const token = await options.getAccessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });

  return http;
}

export type ApiClient = ReturnType<typeof createApiClient>;

// Any axios option is allowed, but every call must say where it goes and how.
type RequestConfig = AxiosRequestConfig &
  Required<Pick<AxiosRequestConfig, "url" | "method">>;

async function request<T>(
  http: AxiosInstance,
  config: RequestConfig,
): Promise<T> {
  try {
    const res = await http.request<ApiResponse<T>>(config);
    return res.data.data as T;
  } catch (e) {
    if (isAxiosError<ApiResponse<unknown>>(e)) {
      throw new ApiError(e.message, e.response?.data, e.response?.status);
    }
    throw e;
  }
}
