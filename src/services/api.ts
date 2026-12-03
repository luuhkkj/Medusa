import axios from "axios";
import { obterToken } from "../lib/auth";
import { getApiBaseUrl } from "./apiConfig";

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  if (!getApiBaseUrl()) {
    throw new Error(
      !__DEV__ && process.env.EXPO_PUBLIC_API_URL?.startsWith("http:")
        ? "A API deve usar HTTPS fora do desenvolvimento."
        : "API não configurada. Defina EXPO_PUBLIC_API_URL no arquivo .env."
    );
  }

  const token = obterToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});