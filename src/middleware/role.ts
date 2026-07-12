import { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/apiResponse.js";
import type { UserRole } from "../types/express.js";

export const authorize =
  (...roles: UserRole[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, "Not authorized", 401);
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, "Access denied. Insufficient permissions", 403);
    }

    next();
  };

export const adminOnly = authorize("admin");
export const userOnly = authorize("user");
