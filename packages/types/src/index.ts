// Shared types across the monorepo

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export type ApiError = {
  code: string;
  message: string;
  statusCode: number;
};

