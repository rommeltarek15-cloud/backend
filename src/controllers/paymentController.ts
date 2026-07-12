import { Request, Response, NextFunction } from "express";
import {
  uploadPaymentReceipt,
  getPaymentStatus,
  reviewPayment,
  listPayments,
  validateCoupon,
} from "../services/paymentService.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { isSupportedImageBuffer } from "../utils/fileSniff.js";

export const validateCouponCode = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { code } = req.body;
    const coupon = await validateCoupon(code);
    sendSuccess(res, coupon, "Coupon is valid");
  } catch (error) {
    next(error);
  }
};

export const uploadReceipt = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Receipt image is required",
      });
      return;
    }
    if (!isSupportedImageBuffer(req.file.buffer)) {
      res.status(400).json({
        success: false,
        message: "Uploaded file content is not a valid image",
      });
      return;
    }

    const payment = await uploadPaymentReceipt(
      req.user!._id.toString(),
      req.file,
      req.body.couponCode,
      req.body.planType,
    );
    sendSuccess(res, payment, "Payment receipt uploaded successfully", 201);
  } catch (error) {
    next(error);
  }
};

export const getStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await getPaymentStatus(req.user!._id.toString());
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const reviewPaymentByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await reviewPayment(
      req.params.id,
      req.user!._id.toString(),
      req.body.status,
      req.body.rejectionReason,
    );
    sendSuccess(res, result, "Payment reviewed successfully");
  } catch (error) {
    next(error);
  }
};

export const getAllPayments = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await listPayments({
      status: req.query.status as "pending" | "verified" | "rejected" | undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
    });
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};
