import { IBaseRepository, FindAllOptions, PaginatedResult } from './IBaseRepository.js';

export interface UserFilters {
  search?: string;
  usertype?: 'User' | 'Moderator' | 'Admin';
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  page: number;
  limit: number;
}

export interface UserWithStats {
  id: string;
  username: string;
  email: string;
  usertype: 'User' | 'Moderator' | 'Admin';
  createdAt: Date;
  updatedAt: Date;
  stats: {
    totalSubmissions: number;
    acceptedSubmissions: number;
    acceptanceRate: number;
    problemsSolved: number;
    rank?: number;
  };
}

export interface IUserRepository extends IBaseRepository<any> {
  findByUsername(username: string): Promise<any | null>;
  findByEmail(email: string): Promise<any | null>;
  findUsersWithStats(filters: UserFilters): Promise<PaginatedResult<any>>;
  updateRole(userId: string, role: 'User' | 'Moderator' | 'Admin'): Promise<any>;
  findByOAuthProvider(provider: string, providerId: string): Promise<any | null>;
  createWithOAuth(userData: any): Promise<any>;
  getUserStats(userId: string): Promise<any>;
}
