import type { Response } from "express";

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200,
  messageAr?: string,
) => {
  res.status(statusCode).json({
    success: true,
    ...(message && { message }),
    ...(messageAr && { messageAr }),
    data,
  });
};

export const sendError = (
  res: Response,
  message: string,
  statusCode = 400,
  errors?: unknown,
  messageAr?: string,
) => {
  res.status(statusCode).json({
    success: false,
    message,
    ...(messageAr && { messageAr }),
    ...(errors !== undefined && { errors }),
  });
};
