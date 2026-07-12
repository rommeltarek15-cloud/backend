import { Request, Response, NextFunction } from "express";
import multer from "multer";

export class AppError extends Error {
  statusCode: number;
  messageAr?: string;

  constructor(message: string, statusCode = 400, messageAr?: string) {
    super(message);
    this.statusCode = statusCode;
    this.messageAr = messageAr;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const notFound = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      messageAr: err.messageAr,
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "File size exceeds the allowed limit"
          : err.message,
    });
    return;
  }

  console.error("Error:", err);

  // Specific Cloudinary Error Handling
  if (err.message?.includes("Account usage limit reached") || err.message?.includes("Over quota")) {
    res.status(403).json({
      success: false,
      message: "The upload limit has been reached. Please contact support or upgrade storage.",
      messageAr: "لقد تم الوصول إلى الحد الأقصى للرفع. يرجى التواصل مع الدعم الفني أو ترقية باقة التخزين.",
    });
    return;
  }

  res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
};
