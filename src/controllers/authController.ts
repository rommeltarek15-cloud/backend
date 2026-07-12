import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import User from "../models/User.js";
import {
  generateAccessToken,
  generateRefreshToken,
  getSessionDurationMs,
  verifyToken,
} from "../utils/generateToken.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import { getUserDashboard, updatePreferredLanguage } from "../services/userService.js";
import { notifyAdmins } from "../services/notificationService.js";
import { mapUserProfile } from "../utils/userMapper.js";
import {
  requestPasswordResetOtp,
  resetPasswordWithOtp,
} from "../services/passwordResetService.js";

const REFRESH_TOKEN_NAME = "nw_refresh";
const CSRF_COOKIE_NAME = "nw_csrf";

const getRefreshCookieOptions = (role: string) => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? ("none" as const) : ("lax" as const),
    maxAge: getSessionDurationMs(role),
    path: "/",
  };
};

const getCsrfCookieOptions = (role: string) => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? ("none" as const) : ("lax" as const),
    maxAge: getSessionDurationMs(role),
    path: "/",
  };
};

const issueTokens = (res: Response, userId: string, role: string): { accessToken: string; csrfToken: string } => {
  const accessToken = generateAccessToken(userId, role);
  const refreshToken = generateRefreshToken(userId, role);
  const csrfToken = crypto.randomBytes(32).toString("hex");

  // Set Refresh Token in HttpOnly cookie
  res.cookie(REFRESH_TOKEN_NAME, refreshToken, getRefreshCookieOptions(role));
  
  // Set CSRF token in normal cookie (accessible by JS)
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions(role));

  return { accessToken, csrfToken };
};

export const refresh = async (req: Request, res: Response) => {
  const refreshToken = req.cookies[REFRESH_TOKEN_NAME];

  if (!refreshToken) {
    return sendError(res, "Refresh token missing", 401);
  }

  const decoded = verifyToken(refreshToken, true);
  if (!decoded?._id) {
    return sendError(res, "Invalid refresh token", 401);
  }

  const user = await User.findById(decoded._id);
  if (!user || !user.isActive) {
    return sendError(res, "User not found or inactive", 401);
  }

  const { accessToken, csrfToken } = issueTokens(res, user._id.toString(), user.role);

  res.json({
    success: true,
    accessToken,
    csrfToken,
  });
};

export const register = async (req: Request, res: Response) => {
  const { name, email, password, preferredLanguage = "en" } = req.body;

  const userExists = await User.findOne({ email });
  if (userExists) {
    return sendError(res, "User already exists with this email", 400);
  }

  const user = await User.create({
    name,
    email,
    password,
    preferredLanguage,
    authProvider: "local",
  });

  const { accessToken, csrfToken } = issueTokens(res, user._id.toString(), user.role);

  // Notify Admins
  await notifyAdmins({
    title: "New User Registered",
    titleAr: "تسجيل مستخدم جديد",
    message: `New user registered: ${user.name} (${user.email})`,
    messageAr: `مستخدم جديد سجل في الموقع: ${user.name} (${user.email})`,
    type: "new_user",
  });

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: mapUserProfile(user),
    accessToken,
    csrfToken,
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    return sendError(res, "Invalid email or password", 401);
  }

  if (user.authProvider !== "local") {
    return sendError(
      res,
      `Please login with ${user.authProvider}`,
      400,
    );
  }

  if (!user.isActive) {
    return sendError(res, "Your account has been deactivated", 401);
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    return sendError(res, "Invalid email or password", 401);
  }

  user.lastLogin = new Date();
  await user.save();

  const { accessToken, csrfToken } = issueTokens(res, user._id.toString(), user.role);

  res.json({
    success: true,
    message: "Login successful",
    data: mapUserProfile(user),
    accessToken,
    csrfToken,
  });
};

export const adminLogin = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email, role: "admin" }).select("+password");
  if (!user) {
    return sendError(res, "Invalid admin credentials", 401);
  }

  if (!user.isActive) {
    return sendError(res, "Your account has been deactivated", 401);
  }

  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    return sendError(res, "Invalid admin credentials", 401);
  }

  user.lastLogin = new Date();
  await user.save();

  const { accessToken, csrfToken } = issueTokens(res, user._id.toString(), user.role);

  res.json({
    success: true,
    message: "Admin login successful",
    data: mapUserProfile(user),
    accessToken,
    csrfToken,
  });
};

export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await getUserDashboard(req.user!._id.toString());
    const { accessToken, csrfToken } = issueTokens(res, req.user!._id.toString(), req.user!.role);

    res.json({ success: true, data: profile, accessToken, csrfToken });
  } catch (error) {
    next(error);
  }
};

export const updateLanguage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await updatePreferredLanguage(
      req.user!._id.toString(),
      req.body.preferredLanguage,
    );
    sendSuccess(res, result, "Language updated successfully");
  } catch (error) {
    next(error);
  }
};

const getFrontendBase = () => {
  const url = process.env.FRONTEND_URL || "http://localhost:3000";
  return url.replace(/\/$/, "");
};

export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email } = req.body;
    await requestPasswordResetOtp(email);
    sendSuccess(
      res,
      null,
      "If an account exists with this email, a verification code has been sent.",
    );
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, otp, newPassword } = req.body;
    await resetPasswordWithOtp(email, otp, newPassword);
    sendSuccess(res, null, "Password reset successfully. You can now sign in.");
  } catch (error) {
    next(error);
  }
};

export const oauthCallback = (req: Request, res: Response) => {
  const user = req.user as InstanceType<typeof User> | undefined;
  const frontendUrl = getFrontendBase();
  const lang = user?.preferredLanguage || "en";

  if (!user) {
    return res.redirect(
      `${frontendUrl}/${lang}/login?error=oauth_failed`,
    );
  }

  if (user.role === "admin") {
    return res.redirect(
      `${frontendUrl}/${lang}/login?error=admin_oauth_not_allowed`,
    );
  }

  const { accessToken } = issueTokens(res, user._id.toString(), user.role);

  // Still use fragment for OAuth because the initial redirect is cross-site
  // but we only send the short-lived Access Token. Refresh Token is in HttpOnly cookie.
  res.redirect(`${frontendUrl}/${lang}/auth/callback?provider=${user.authProvider}#token=${accessToken}`);
};

export const oauthFailure = (req: Request, res: Response) => {
  const frontendUrl = getFrontendBase();
  const lang = (req.query.lang as string) || "en";
  res.redirect(`${frontendUrl}/${lang}/login?error=oauth_failed`);
};

export const logout = (_req: Request, res: Response) => {
  const clearOptions = { path: "/", maxAge: 0 };
  res.clearCookie(REFRESH_TOKEN_NAME, clearOptions);
  res.clearCookie(CSRF_COOKIE_NAME, clearOptions);
  sendSuccess(res, null, "Logged out successfully");
};
