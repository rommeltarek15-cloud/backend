import { Request, Response, NextFunction } from "express";
import User from "../models/User.js";
import { verifyToken } from "../utils/generateToken.js";
import { sendError } from "../utils/apiResponse.js";
import type { JwtPayload } from "../types/express.js";

const parseCookieValue = (cookieHeader: string | undefined, key: string) => {
  return cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${key}=`))
    ?.split("=")[1];
};

const isUnsafeMethod = (method: string) =>
  ["POST", "PATCH", "PUT", "DELETE"].includes(method.toUpperCase());

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    let token: string | undefined;
    const cookieHeader = req.headers.cookie;
    const authCookie = parseCookieValue(cookieHeader, "nw_auth");
    const csrfCookie = parseCookieValue(cookieHeader, "nw_csrf");

    const bearerToken =
      req.headers.authorization?.startsWith("Bearer")
        ? req.headers.authorization.split(" ")[1]
        : undefined;
    const cookieToken = authCookie ? decodeURIComponent(authCookie) : undefined;

    let authenticatedViaBearer = false;
    if (bearerToken && verifyToken(bearerToken)?._id) {
      token = bearerToken;
      authenticatedViaBearer = true;
    } else if (cookieToken) {
      token = cookieToken;
    } else if (bearerToken) {
      return sendError(res, "Not authorized, invalid token", 401);
    }

    if (!token) {
      return sendError(res, "Not authorized, no token provided", 401);
    }

    // CSRF protects cookie sessions; Bearer tokens are not sent automatically by browsers.
    if (isUnsafeMethod(req.method) && !authenticatedViaBearer) {
      const csrfHeader = req.headers["x-csrf-token"];
      const csrfToken =
        typeof csrfHeader === "string"
          ? csrfHeader
          : Array.isArray(csrfHeader)
            ? csrfHeader[0]
            : undefined;
      if (!csrfCookie || !csrfToken || decodeURIComponent(csrfCookie) !== csrfToken) {
        return sendError(res, "Invalid CSRF token", 403);
      }
    }

    const decoded = verifyToken(token) as JwtPayload | null;
    if (!decoded?._id) {
      return sendError(res, "Not authorized, invalid token", 401);
    }

    const user = await User.findById(decoded._id);
    if (!user) {
      return sendError(res, "User not found", 401);
    }

    if (!user.isActive) {
      return sendError(res, "Account is deactivated", 401);
    }

    req.user = { _id: user._id, role: user.role };
    next();
  } catch {
    return sendError(res, "Not authorized", 401);
  }
};
