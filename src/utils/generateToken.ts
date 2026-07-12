import jwt from "jsonwebtoken";

const USER_ACCESS_EXPIRY = "15m";
const USER_REFRESH_EXPIRY = "7d";
const ADMIN_ACCESS_EXPIRY = "30d";
const ADMIN_REFRESH_EXPIRY = "30d";

export const getSessionDurationMs = (role: string): number => {
  if (role === "admin") {
    return 30 * 24 * 60 * 60 * 1000;
  }
  return 7 * 24 * 60 * 60 * 1000;
};

export const generateAccessToken = (userId: string, role: string): string => {
  const expiresIn = role === "admin" ? ADMIN_ACCESS_EXPIRY : USER_ACCESS_EXPIRY;
  return jwt.sign(
    {
      _id: userId,
      role,
    },
    process.env.JWT_SECRET!,
    { expiresIn },
  );
};

export const generateRefreshToken = (userId: string, role: string): string => {
  const expiresIn = role === "admin" ? ADMIN_REFRESH_EXPIRY : USER_REFRESH_EXPIRY;
  return jwt.sign(
    {
      _id: userId,
      role,
    },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET!,
    { expiresIn },
  );
};

export const verifyToken = (token: string, isRefresh = false): any => {
  try {
    const secret = isRefresh 
      ? (process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET!)
      : process.env.JWT_SECRET!;
    return jwt.verify(token, secret);
  } catch (error) {
    return null;
  }
};
