export interface User {
  id: string;
  email: string;
  name: string;
  role: "CUSTOMER" | "AGENT" | "ADMIN";
  phone?: string;
  address?: string;
  agentStatus?: "AVAILABLE" | "BUSY" | "OFFLINE";
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
