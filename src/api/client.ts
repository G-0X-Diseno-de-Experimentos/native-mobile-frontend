import axios, {AxiosError} from 'axios';
import Config from 'react-native-config';

const fallbackBaseUrl = 'http://10.0.2.2:8080';
let authToken: string | null = null;

export const apiClient = axios.create({
  baseURL: Config.API_BASE_URL || fallbackBaseUrl,
  timeout: 15000,
  headers: {'Content-Type': 'application/json'},
});

apiClient.interceptors.request.use(request => {
  if (authToken) {
    request.headers.Authorization = `Bearer ${authToken}`;
  }
  return request;
});

export function setAuthToken(token: string | null) {
  authToken = token;
}

export interface ApiFailure {
  status?: number;
  message: string;
  fields?: Record<string, string>;
}

export function normalizeApiError(error: unknown): ApiFailure {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<
      string | {message?: string; error?: string; fields?: Record<string, string>}
    >;
    const data = axiosError.response?.data;
    const responseMessage =
      typeof data === 'string' ? data : data?.message || data?.error;

    return {
      status: axiosError.response?.status,
      message:
        responseMessage ||
        (axiosError.code === 'ECONNABORTED'
          ? 'La solicitud tardó demasiado.'
          : 'No se pudo conectar con el servidor.'),
      fields: typeof data === 'object' ? data?.fields : undefined,
    };
  }

  return {
    message: error instanceof Error ? error.message : 'Ocurrió un error inesperado.',
  };
}
