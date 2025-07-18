import { IBaseService } from './IBaseService.js';

export interface IUser {
  id: string;
  email: string;
  username?: string;
  isVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken?: string;
}

export interface ILoginResult {
  user: IUser;
  tokens: IAuthTokens;
}

export interface IAuthService extends IBaseService {
  login(email: string, password: string): Promise<ILoginResult>;
  register(email: string, password: string, username?: string): Promise<ILoginResult>;
  logout(userId: string): Promise<void>;
  refreshToken(refreshToken: string): Promise<IAuthTokens>;
  verifyToken(token: string): Promise<IUser>;
  changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  verifyEmail(token: string): Promise<void>;
}
