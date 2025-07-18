import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";

import User from "../models/user.model.js";
import Token from "../models/token.model.js";
import { LoginDTO, RegisterDTO } from "../dtos/AuthDTO.js";
import { ErrorHandler } from "../errors/index.js";
import { ValidationError, ConflictError, UnauthorizedError, NotFoundError } from "../errors/AppError.js";
import { ValidatedRequest } from "../middleware/validation.js";

const REFRESH_EXPIRY_MS = Number(process.env.TOKEN_EXPIRY) || 7 * 24 * 60 * 60 * 1000;

// Helper function to maintain the same response structure
const sendSuccess = (res: Response, statusCode: number, message: string, data?: any) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

export const signup = ErrorHandler.catchAsync(async (req: ValidatedRequest<RegisterDTO>, res: Response, next: NextFunction) => {
  const { email, password, username } = req.validatedData;

  // Check for existing email
  const existingEmail = await User.findOne({ where: { email } });
  if (existingEmail) {
    throw new ConflictError("Email already in use", "auth_signup");
  }

  // Check for existing username
  if (username) {
    const existingUsername = await User.findOne({ where: { username } });
    if (existingUsername) {
      throw new ConflictError("Username already in use", "auth_signup");
    }
  }

  // Create new user
  const userData: any = {
    email,
    password,
    usertype: "User",
  };
  
  if (username) {
    userData.username = username;
  }

  const newUser = await User.create(userData);

  return sendSuccess(res, 201, "User created successfully", { id: newUser.id });
});

export const login = ErrorHandler.catchAsync(async (req: ValidatedRequest<LoginDTO>, res: Response, next: NextFunction) => {
  const { email, password } = req.validatedData;

  // Find user by email
  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new UnauthorizedError("Invalid credentials", "auth_login");
  }

  // Verify password
  const userPassword = user.password;
  if (!userPassword) {
    throw new UnauthorizedError("Invalid credentials", "auth_login");
  }
  
  const isValidPassword = await bcrypt.compare(password, userPassword);
  if (!isValidPassword) {
    throw new UnauthorizedError("Invalid credentials", "auth_login");
  }

  // Generate tokens
  const accessToken = jwt.sign(
    { id: user.id },
    process.env.JWT_SECRET as string,
    { expiresIn: "15m" }
  );
  
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.REFRESH_SECRET as string,
    { expiresIn: "7d" }
  );

  // Store refresh token
  await Token.create({
    userId: user.id,
    refreshToken,
    userAgent: req.headers["user-agent"],
    ipAddress: req.ip,
    expiresAt: new Date(Date.now() + REFRESH_EXPIRY_MS),
  });

  // Set cookie
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
    maxAge: REFRESH_EXPIRY_MS,
  });

  return sendSuccess(res, 200, "Logged in successfully", { accessToken });
});

export const logout = ErrorHandler.catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const { refreshToken } = req.cookies;
  
  if (!refreshToken) {
    throw new ValidationError("Refresh token is required", "auth_logout");
  }

  const deletedCount = await Token.destroy({ where: { refreshToken } });
  if (deletedCount === 0) {
    throw new NotFoundError("Refresh token not found", "auth_logout");
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
  });

  return sendSuccess(res, 200, "Logged out successfully");
});

export const getProfile = ErrorHandler.catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const usernameOrId = req.params.username;

  const user = await User.findOne({
    where: {
      [Op.or]: [
        { username: usernameOrId },
        { id: usernameOrId }
      ]
    },
    attributes: ["id", "username", "usertype", "createdAt"],
  });

  if (!user) {
    throw new NotFoundError("User not found", "auth_profile");
  }

  return sendSuccess(res, 200, "Profile fetched", user);
});

export const getMe = ErrorHandler.catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const userId = (req as any).user.id;
  
  const user = await User.findByPk(userId, {
    attributes: ["id", "username", "email", "usertype", "createdAt"],
  });
  
  if (!user) {
    throw new NotFoundError("Authenticated user not found", "auth_me");
  }

  return sendSuccess(res, 200, "Profile fetched", user);
});

export const refresh = ErrorHandler.catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const token = req.cookies["refreshToken"];
  
  if (!token) {
    throw new UnauthorizedError("No refresh token provided", "auth_refresh");
  }

  let payload: any;
  try {
    payload = jwt.verify(token, process.env.REFRESH_SECRET!);
  } catch (err) {
    throw new UnauthorizedError("Invalid or expired refresh token", "auth_refresh");
  }

  const storedToken = await Token.findOne({
    where: { refreshToken: token },
  });
  
  if (!storedToken) {
    throw new UnauthorizedError("Refresh token revoked", "auth_refresh");
  }

  // Generate new tokens
  const newAccessToken = jwt.sign({ id: payload.id }, process.env.JWT_SECRET!, {
    expiresIn: "15m",
  });
  
  const newRefreshToken = jwt.sign(
    { id: payload.id },
    process.env.REFRESH_SECRET!,
    { expiresIn: "7d" }
  );

  // Update stored token
  storedToken.refreshToken = newRefreshToken;
  await storedToken.save();

  // Set new cookie
  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v1/auth",
    maxAge: REFRESH_EXPIRY_MS,
  });

  return sendSuccess(res, 200, "Token refreshed", {
    accessToken: newAccessToken,
  });
});
