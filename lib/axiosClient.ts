import {create} from 'axios';
import { useAuth } from '@/lib/auth';

export const axiosClient = create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 10000,
});

axiosClient.interceptors.request.use((config) => {
  const token = useAuth.getState().session?.token;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});