import { Request, Response, NextFunction } from "express";
import {
  getUserDashboard,
  saveQuestionnaire,
  getUserPlan,
  getAllFoods,
  createProfileUpdateRequest,
} from "../services/userService.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const getFoods = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await getAllFoods();
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const requestProfileUpdate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await createProfileUpdateRequest(
      req.user!._id.toString(),
      req.body,
    );
    sendSuccess(res, data, "Profile update request sent successfully", 200, "تم إرسال طلب تحديث الملف الشخصي بنجاح");
  } catch (error) {
    next(error);
  }
};

export const getDashboard = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await getUserDashboard(req.user!._id.toString());
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const submitQuestionnaire = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await saveQuestionnaire(req.user!._id.toString(), req.body);
    sendSuccess(res, data, "Questionnaire saved successfully", 200, "تم حفظ الاستبيان بنجاح");
  } catch (error) {
    next(error);
  }
};

export const getPlan = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await getUserPlan(req.user!._id.toString());
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const uploadImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: "No image provided" });
      return;
    }

    const { uploadToCloudinary } = await import("../services/cloudinaryService.js");
    const { isSupportedImageBuffer } = await import("../utils/fileSniff.js");

    if (!isSupportedImageBuffer(req.file.buffer)) {
      res.status(400).json({ success: false, message: "Invalid image format" });
      return;
    }

    const result = await uploadToCloudinary(req.file.buffer, "inbody");
    sendSuccess(res, result, "Image uploaded successfully");
  } catch (error) {
    next(error);
  }
};

export const completeTutorial = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { markTutorialAsSeen } = await import("../services/userService.js");
    const data = await markTutorialAsSeen(req.user!._id.toString());
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};
