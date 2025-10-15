export interface RegisterDto {
  email: string;
  password: string;
  name?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    roles: string[];
  };
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface UserResponse {
  id: string;
  email: string;
  roles: string[];
  createdAt?: Date;
}
