import { IBaseService, ServiceResult } from './IBaseService.js';
import { UserFilters, UserWithStats } from '../../repositories/interfaces/IUserRepository.js';
import { PaginatedResult } from '../../repositories/interfaces/IBaseRepository.js';
import { UserData, UserStatsData, PlatformAnalyticsData } from '../types/UserTypes.js';

export interface CreateUserData {
  username: string;
  email: string;
  password?: string;
  usertype?: 'User' | 'Moderator' | 'Admin';
  githubId?: string;
  googleId?: string;
}

export interface UpdateUserData {
  username?: string;
  email?: string;
  usertype?: 'User' | 'Moderator' | 'Admin';
}

export interface UserRoleUpdateData {
  usertype: 'User' | 'Moderator' | 'Admin';
  reason?: string;
  updatedBy: string;
}

export interface IUserService extends IBaseService {
  // User CRUD operations
  createUser(userData: CreateUserData): Promise<ServiceResult<UserData>>;
  getUserById(userId: string): Promise<ServiceResult<UserData>>;
  getUserByUsername(username: string): Promise<ServiceResult<UserData>>;
  getUserByEmail(email: string): Promise<ServiceResult<UserData>>;
  updateUser(userId: string, userData: UpdateUserData): Promise<ServiceResult<UserData>>;
  deleteUser(userId: string, deletedBy: string, reason?: string): Promise<ServiceResult<void>>;

  // User management operations
  getUsersWithStats(filters: UserFilters): Promise<ServiceResult<PaginatedResult<UserWithStats>>>;
  updateUserRole(userId: string, roleData: UserRoleUpdateData): Promise<ServiceResult<UserData>>;
  getUserStats(userId: string): Promise<ServiceResult<UserStatsData>>;

  // OAuth operations
  findOrCreateOAuthUser(provider: string, providerData: any): Promise<ServiceResult<UserData>>;

  // Admin operations
  getPlatformUserAnalytics(): Promise<ServiceResult<PlatformAnalyticsData>>;
}
