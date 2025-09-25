import { IBaseService } from './IBaseService.js';

export interface IUser {
  id: string;
  email: string;
  username: string;
  usertype: 'Admin' | 'Moderator' | 'User';
  githubId?: string;
  googleId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ILoginResult {
  user: IUser;
  accessToken: string;
  refreshToken: string;
}

export interface ISignupData {
  username: string;
  email: string;
  password: string;
}

export interface ILoginData {
  email: string;
  password: string;
  userAgent: string;
  ipAddress: string;
}

export interface IOAuthData {
  user: {
    username: string;
    email: string;
    githubId?: string;
    googleId?: string;
  };
  userAgent: string;
  ipAddress: string;
}

export interface IUpdateUserData {
  username?: string;
  email?: string;
}

export interface IAuthService extends IBaseService {
  signup(data: ISignupData): Promise<ILoginResult>;
  login(data: ILoginData): Promise<ILoginResult>;
  logout(refreshToken: string): Promise<void>;
  refreshToken(refreshToken: string): Promise<IAuthTokens>;
  getUserById(userId: string): Promise<IUser | null>;
  getUserByUsername(username: string): Promise<IUser | null>;
  updateUser(userId: string, data: IUpdateUserData): Promise<IUser>;
  handleOAuthLogin(data: IOAuthData): Promise<ILoginResult>;
  verifyToken(token: string): Promise<IUser>;
  changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  verifyEmail(token: string): Promise<void>;
}
