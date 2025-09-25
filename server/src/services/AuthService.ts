import { 
  IAuthService, 
  IUser, 
  ILoginResult, 
  IAuthTokens,
  ISignupData,
  ILoginData,
  IOAuthData,
  IUpdateUserData 
} from '../interfaces/IAuthService.js';
import { 
  ValidationError,
  UnauthorizedError,
  ConflictError,
  NotFoundError
} from '../errors/UnifiedErrors.js';
import User from '../models/user.model.js';
import Token from '../models/token.model.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';

export class AuthService implements IAuthService {
  
  async signup(data: ISignupData): Promise<ILoginResult> {
    const { username, email, password } = data;

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ email }, { username }]
      }
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ConflictError('Email already registered');
      }
      if (existingUser.username === username) {
        throw new ConflictError('Username already taken');
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      usertype: 'User'
    });

    // Generate tokens
    const tokens = await this.generateTokens(user.id, 'Unknown', 'Unknown');

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        usertype: user.usertype,
        githubId: user.githubId,
        googleId: user.googleId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    };
  }

  async login(data: ILoginData): Promise<ILoginResult> {
    const { email, password, userAgent, ipAddress } = data;

    // Find user by email
    const user = await User.findOne({ where: { email } });

    if (!user || !user.password) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify password
    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, userAgent, ipAddress);

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        usertype: user.usertype,
        githubId: user.githubId,
        googleId: user.googleId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    };
  }

  async logout(refreshToken: string): Promise<void> {
    await Token.destroy({
      where: { refreshToken }
    });
  }

  async refreshToken(refreshToken: string): Promise<IAuthTokens> {
    const tokenRecord = await Token.findOne({
      where: { refreshToken },
      include: [{ model: User, as: 'user' }]
    });

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Generate new tokens
    const tokens = await this.generateTokens(
      tokenRecord.userId,
      tokenRecord.userAgent || 'Unknown',
      tokenRecord.ipAddress || 'Unknown'
    );

    // Remove old token
    await tokenRecord.destroy();

    return tokens;
  }

  async getUserById(userId: string): Promise<IUser | null> {
    const user = await User.findByPk(userId);
    
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      usertype: user.usertype,
      githubId: user.githubId,
      googleId: user.googleId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  async getUserByUsername(username: string): Promise<IUser | null> {
    const user = await User.findOne({ where: { username } });
    
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      usertype: user.usertype,
      githubId: user.githubId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  async updateUser(userId: string, data: IUpdateUserData): Promise<IUser> {
    const user = await User.findByPk(userId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Check for conflicts if updating username or email
    if (data.username && data.username !== user.username) {
      const existingUser = await User.findOne({ where: { username: data.username } });
      if (existingUser) {
        throw new ConflictError('Username already taken');
      }
    }

    if (data.email && data.email !== user.email) {
      const existingUser = await User.findOne({ where: { email: data.email } });
      if (existingUser) {
        throw new ConflictError('Email already registered');
      }
    }

    // Update user
    await user.update(data);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      usertype: user.usertype,
      githubId: user.githubId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
  }

  async handleOAuthLogin(data: IOAuthData): Promise<ILoginResult> {
    const { user: oauthUser, userAgent, ipAddress } = data;

    let user = await User.findOne({
      where: {
        [Op.or]: [
          { githubId: oauthUser.githubId },
          { googleId: oauthUser.googleId },
          { email: oauthUser.email }
        ].filter(Boolean) // Remove undefined conditions
      }
    });

    if (!user) {
      // Create new user from OAuth data
      user = await User.create({
        username: oauthUser.username,
        email: oauthUser.email,
        githubId: oauthUser.githubId,
        googleId: oauthUser.googleId,
        usertype: 'User'
      });
    } else {
      // Link OAuth account to existing user
      const updateData: any = {};
      if (!user.githubId && oauthUser.githubId) {
        updateData.githubId = oauthUser.githubId;
      }
      if (!user.googleId && oauthUser.googleId) {
        updateData.googleId = oauthUser.googleId;
      }
      if (Object.keys(updateData).length > 0) {
        await user.update(updateData);
      }
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, userAgent, ipAddress);

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        usertype: user.usertype,
        githubId: user.githubId,
        googleId: user.googleId,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    };
  }

  async verifyToken(token: string): Promise<IUser> {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      const user = await this.getUserById(decoded.userId);
      
      if (!user) {
        throw new UnauthorizedError('User not found');
      }

      return user;
    } catch (error) {
      throw new UnauthorizedError('Invalid token');
    }
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const user = await User.findByPk(userId);

    if (!user || !user.password) {
      throw new NotFoundError('User not found');
    }

    const isValidPassword = await user.comparePassword(oldPassword);
    if (!isValidPassword) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await user.update({ password: hashedPassword });
  }

  async resetPassword(email: string): Promise<void> {
    // Implementation for password reset would go here
    // This would typically involve sending an email with a reset token
    throw new Error('Password reset not implemented yet');
  }

  async verifyEmail(token: string): Promise<void> {
    // Implementation for email verification would go here
    throw new Error('Email verification not implemented yet');
  }

  private async generateTokens(
    userId: string,
    userAgent: string,
    ipAddress: string
  ): Promise<IAuthTokens> {
    const accessToken = jwt.sign(
      { userId, type: 'access' },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId, type: 'refresh' },
      process.env.REFRESH_SECRET!,
      { expiresIn: '7d' }
    );

    // Store refresh token in database
    await Token.create({
      userId,
      refreshToken,
      userAgent,
      ipAddress,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    });

    return {
      accessToken,
      refreshToken
    };
  }
}
