import bcrypt from 'bcrypt';
import { IUserRepository, UserFilters, UserWithStats } from '../repositories/interfaces/IUserRepository.js';
import { ISubmissionRepository } from '../repositories/interfaces/ISubmissionRepository.js';
import User from '../models/user.model.js';
type UserRole = "Admin" | "Moderator" | "User";
import { CreateUserInput, UpdateUserRoleInput } from '../validation/schemas/UserSchemas.js';
import { 
  UserNotFoundError, 
  DuplicateResourceError, 
  InvalidOperationError,
  BadRequestError
} from '../errors/DomainErrors.js';
import { IUserService, CreateUserData, UpdateUserData, UserRoleUpdateData } from './interfaces/IUserService.js';
import { ServiceResult, ServiceResultImpl } from './interfaces/IBaseService.js';
import { PaginatedResult } from '../repositories/interfaces/IBaseRepository.js';
import { 
  UserData, 
  UserStatsData, 
  UserWithStatsData, 
  OAuthProviderData, 
  PlatformAnalyticsData,
  CreateOAuthUserData 
} from './types/UserTypes.js';



export class UserService implements IUserService {
  constructor(
    private userRepository: IUserRepository,
    private submissionRepository: ISubmissionRepository
  ) {}

    async createUser(userData: CreateUserInput): Promise<ServiceResult<User>> {
    try {
      // Check if email already exists
      const existingUserByEmail = await this.userRepository.findByEmail(userData.email);
      if (existingUserByEmail) {
        throw new DuplicateResourceError('User', 'email', userData.email);
      }

      // Check if username already exists  
      const existingUserByUsername = await this.userRepository.findByUsername(userData.username);
      if (existingUserByUsername) {
        throw new DuplicateResourceError('User', 'username', userData.username);
      }

      // Hash password if provided
            const createData: CreateUserInput = {
        ...userData,
        usertype: userData.usertype || 'User' // Apply default if not provided
      };

      if (userData.password) {
        createData.password = await bcrypt.hash(userData.password, 12);
      }

      const user = await this.userRepository.create(createData);
      
      // Remove password from response
      const { password, ...userResponse } = user;

      return ServiceResultImpl.success(userResponse, 'User created successfully');
        } catch (error) {
      if (error instanceof DuplicateResourceError) {
        return ServiceResultImpl.failure((error as Error).message, [(error as Error).message]);
      }
      return ServiceResultImpl.failure('Failed to create user', [(error as Error).message]);
    }
  }

  async getUserById(userId: string): Promise<ServiceResult<UserData>> {
    try {
      const user = await this.userRepository.findById(userId);
      if (!user) {
        throw new UserNotFoundError(userId);
      }

      // Remove password from response
      const { password, ...userResponse } = user;
      return ServiceResultImpl.success(userResponse);
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return ServiceResultImpl.failure(error.message, [error.message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async getUserByUsername(username: string): Promise<ServiceResult<UserData>> {
    try {
      const user = await this.userRepository.findByUsername(username);
      if (!user) {
        throw new UserNotFoundError(username);
      }

      // Remove password from response
      const { password, ...userResponse } = user;
      return ServiceResultImpl.success(userResponse);
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return ServiceResultImpl.failure(error.message, [error.message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async getUserByEmail(email: string): Promise<ServiceResult<UserData>> {
    try {
      const user = await this.userRepository.findByEmail(email);
      if (!user) {
        throw new UserNotFoundError(email);
      }

      // Remove password from response
      const { password, ...userResponse } = user;
      return ServiceResultImpl.success(userResponse);
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return ServiceResultImpl.failure(error.message, [error.message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async updateUser(userId: string, userData: UpdateUserData): Promise<ServiceResult<UserData>> {
    try {
      const existingUser = await this.userRepository.findById(userId);
      if (!existingUser) {
        throw new UserNotFoundError(userId);
      }

      // Check for duplicates if updating username or email
      if (userData.username && userData.username !== existingUser.username) {
        const userWithUsername = await this.userRepository.findByUsername(userData.username);
        if (userWithUsername) {
          throw new DuplicateResourceError('User', 'username', userData.username);
        }
      }

      if (userData.email && userData.email !== existingUser.email) {
        const userWithEmail = await this.userRepository.findByEmail(userData.email);
        if (userWithEmail) {
          throw new DuplicateResourceError('User', 'email', userData.email);
        }
      }

      const updatedUser = await this.userRepository.update(userId, userData);
      
      // Remove password from response
      const { password, ...userResponse } = updatedUser;
      return ServiceResultImpl.success(userResponse, 'User updated successfully');
    } catch (error) {
      if (error instanceof UserNotFoundError || error instanceof DuplicateResourceError) {
        return ServiceResultImpl.failure((error as Error).message, [(error as Error).message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async deleteUser(userId: string, deletedBy: string, reason?: string): Promise<ServiceResult<void>> {
    try {
      const existingUser = await this.userRepository.findById(userId);
      if (!existingUser) {
        throw new UserNotFoundError(userId);
      }

      // Prevent deletion of admin users for security
      if (existingUser.usertype === 'Admin') {
        return ServiceResultImpl.failure(
          'Cannot delete admin users for security reasons',
          ['Admin users cannot be deleted']
        );
      }

      await this.userRepository.delete(userId);

      // Note: Audit logging and cleanup deferred to future implementation
      // Note: User data cleanup handled by database cascade constraints

      return ServiceResultImpl.success(undefined, 'User deleted successfully');
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return ServiceResultImpl.failure(error.message, [error.message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async getUsersWithStats(filters: UserFilters): Promise<ServiceResult<PaginatedResult<UserWithStats>>> {
    try {
      const result = await this.userRepository.findUsersWithStats(filters);
      return ServiceResultImpl.success(result, 'Users retrieved successfully');
    } catch (error) {
      return ServiceResultImpl.error(error as Error);
    }
  }

  async updateUserRole(userId: string, roleData: UserRoleUpdateData): Promise<ServiceResult<UserData>> {
    try {
      const existingUser = await this.userRepository.findById(userId);
      if (!existingUser) {
        throw new UserNotFoundError(userId);
      }

      // Check if user already has this role
      if (existingUser.usertype === roleData.usertype) {
        return ServiceResultImpl.failure(
          `User already has the role: ${roleData.usertype}`,
          [`User already has role ${roleData.usertype}`]
        );
      }

      // Validate role transition (optional business rule)
      // You can add specific rules here if needed

      const updatedUser = await this.userRepository.updateRole(userId, roleData.usertype);

      // Note: Advanced audit logging, notifications, and domain events deferred to future implementation
      
      return ServiceResultImpl.success(updatedUser, `User role updated successfully to ${roleData.usertype}`);
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return ServiceResultImpl.failure(error.message, [error.message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async getUserStats(userId: string): Promise<ServiceResult<UserStatsData>> {
    try {
      const userStats = await this.userRepository.getUserStats(userId);
      if (!userStats) {
        throw new UserNotFoundError(userId);
      }

      return ServiceResultImpl.success(userStats, 'User stats retrieved successfully');
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return ServiceResultImpl.failure(error.message, [error.message]);
      }
      return ServiceResultImpl.error(error as Error);
    }
  }

  async findOrCreateOAuthUser(provider: string, providerData: OAuthProviderData): Promise<ServiceResult<UserData>> {
    try {
      // Try to find existing user by OAuth provider
      const existingUser = await this.userRepository.findByOAuthProvider(provider, providerData.id);
      
      if (existingUser) {
        const { password, ...userResponse } = existingUser;
        return ServiceResultImpl.success(userResponse, 'User found');
      }

      // Check if user exists by email
      if (providerData.email) {
        const userByEmail = await this.userRepository.findByEmail(providerData.email);
        if (userByEmail) {
          // Update existing user with OAuth info
          const updateData: Partial<CreateUserInput> = {};
          if (provider === 'github') {
            updateData.githubId = providerData.id;
          } else if (provider === 'google') {
            updateData.googleId = providerData.id;
          }
          
          const updatedUser = await this.userRepository.update(userByEmail.id, updateData);
          const { password, ...userResponse } = updatedUser;
          return ServiceResultImpl.success(userResponse, 'User linked with OAuth provider');
        }
      }

      // Create new user
      if (!providerData.email) {
        throw new BadRequestError('OAuth provider data must include email');
      }

      const createData: CreateUserInput = {
        username: providerData.username || providerData.login || providerData.email.split('@')[0],
        email: providerData.email,
        usertype: 'User'
      };

      if (provider === 'github') {
        createData.githubId = providerData.id;
      } else if (provider === 'google') {
        createData.googleId = providerData.id;
      }

      return await this.createUser(createData);
    } catch (error) {
      return ServiceResultImpl.error(error as Error);
    }
  }

  async getPlatformUserAnalytics(): Promise<ServiceResult<PlatformAnalyticsData>> {
    try {
      // Get all users
      const allUsers = await this.userRepository.findAll();
      
      // Get recent submissions to determine active users
      const recentSubmissions = await this.submissionRepository.findRecentSubmissions(1000);
      
      // Calculate analytics
      const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const activeUserIds = new Set(
        recentSubmissions
          .filter(submission => new Date(submission.createdAt) >= last24Hours)
          .map(submission => submission.userId)
      );

      // Group users by type
      const usersByType = allUsers.reduce((acc: Record<string, number>, user: UserData) => {
        acc[user.usertype] = (acc[user.usertype] || 0) + 1;
        return acc;
      }, {});

      // Get recent signups (last 7 days)
      const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const recentSignups = allUsers
        .filter((user: UserData) => new Date(user.createdAt) >= lastWeek)
        .sort((a: UserData, b: UserData) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10) as UserData[];

      // Calculate top contributors - simplified for production deployment
      // More complex analytics with user stats deferred to future implementation
      const topContributors: UserWithStats[] = [];

      const analytics: PlatformAnalyticsData = {
        totalUsers: allUsers.length,
        activeUsers: activeUserIds.size,
        usersByType,
        recentSignups,
        topContributors
      };

      return ServiceResultImpl.success(analytics, 'Platform user analytics retrieved successfully');
    } catch (error) {
      return ServiceResultImpl.error(error as Error);
    }
  }
}
