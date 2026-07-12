import { Request, Response, NextFunction } from "express";
import {
  getDashboardStats,
  listUsers,
  getUserById,
  updateUser,
  deleteUser,
  setQuestionnaireEditable,
  uploadDietPlan,
  deleteDietPlan,
  setPlanVisibility,
  listFoods,
  createFood,
  updateFood,
  deleteFood,
  getSettings as getSettingsService,
  updateSettings as updateSettingsService,
  listCoupons as listCouponsService,
  createCoupon as createCouponService,
  deleteCoupon as deleteCouponService,
  listProfileUpdateRequests,
  reviewProfileRequest,
} from "../services/adminService.js";
import { sendSuccess } from "../utils/apiResponse.js";
import type { AccountStatus } from "../types/express.js";
import { isPdfBuffer, isSupportedImageBuffer } from "../utils/fileSniff.js";

export const dashboardStats = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const stats = await getDashboardStats();
    sendSuccess(res, stats);
  } catch (error) {
    next(error);
  }
};

// Profile Update Requests
export const getProfileUpdateRequests = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const requests = await listProfileUpdateRequests();
    sendSuccess(res, requests);
  } catch (error) {
    next(error);
  }
};

export const reviewProfileUpdateRequest = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { status, adminComment } = req.body;
    const request = await reviewProfileRequest(
      req.params.id,
      status,
      adminComment,
    );
    sendSuccess(
      res,
      request,
      `Request ${status} successfully`,
      200,
      status === "approved" ? "تم قبول الطلب بنجاح" : "تم رفض الطلب"
    );
  } catch (error) {
    next(error);
  }
};

// Food Management
export const getFoods = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const foods = await listFoods();
    sendSuccess(res, foods);
  } catch (error) {
    next(error);
  }
};

export const postFood = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (req.file && !isSupportedImageBuffer(req.file.buffer)) {
      res.status(400).json({ success: false, message: "Invalid image content" });
      return;
    }
    const food = await createFood(req.body, req.file);
    sendSuccess(res, food, "Food item created successfully", 201, "تم إضافة نوع الطعام بنجاح");
  } catch (error) {
    next(error);
  }
};

export const patchFood = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (req.file && !isSupportedImageBuffer(req.file.buffer)) {
      res.status(400).json({ success: false, message: "Invalid image content", messageAr: "محتوى الصورة غير صالح" });
      return;
    }
    const food = await updateFood(req.params.id, req.body, req.file);
    sendSuccess(res, food, "Food item updated successfully", 200, "تم تحديث بيانات الطعام بنجاح");
  } catch (error) {
    next(error);
  }
};

export const removeFood = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await deleteFood(req.params.id);
    sendSuccess(res, result, "Food item deleted successfully", 200, "تم حذف الطعام بنجاح");
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await listUsers({
      search: req.query.search as string | undefined,
      status: req.query.status as AccountStatus | undefined,
      goal: req.query.goal as string | undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
    });
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const getUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await getUserById(req.params.id);
    sendSuccess(res, data);
  } catch (error) {
    next(error);
  }
};

export const patchUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await updateUser(
      req.params.id,
      req.body,
      req.user!._id.toString(),
    );
    sendSuccess(res, user, "User updated successfully", 200, "تم تحديث بيانات المستخدم بنجاح");
  } catch (error) {
    next(error);
  }
};

export const removeUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    await deleteUser(req.params.id);
    sendSuccess(res, null, "User deleted successfully", 200, "تم حذف المستخدم بنجاح");
  } catch (error) {
    next(error);
  }
};

export const toggleQuestionnaireEdit = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = await setQuestionnaireEditable(
      req.params.id,
      req.body.isEditable,
    );
    sendSuccess(res, user, "Questionnaire edit permission updated", 200, "تم تحديث صلاحية تعديل الاستبيان");
  } catch (error) {
    next(error);
  }
};

export const uploadPlan = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "PDF file is required",
        messageAr: "ملف PDF مطلوب",
      });
      return;
    }
    if (!isPdfBuffer(req.file.buffer)) {
      res.status(400).json({
        success: false,
        message: "Uploaded file content is not a valid PDF",
        messageAr: "محتوى الملف المرفوع ليس ملف PDF صالح",
      });
      return;
    }

    const dietPlan = await uploadDietPlan(
      req.params.userId,
      req.user!._id.toString(),
      req.file,
    );
    sendSuccess(res, dietPlan, "Diet plan uploaded successfully", 201, "تم رفع خطة التغذية بنجاح");
  } catch (error) {
    next(error);
  }
};

export const updatePlanVisibility = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const dietPlan = await setPlanVisibility(
      req.params.userId,
      req.body.isVisible,
    );
    sendSuccess(res, dietPlan, "Plan visibility updated", 200, "تم تحديث حالة ظهور الخطة");
  } catch (error) {
    next(error);
  }
};

export const removePlan = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await deleteDietPlan(req.params.planId, req.user!._id.toString());
    sendSuccess(res, result, "Diet plan deleted successfully");
  } catch (error) {
    next(error);
  }
};

// Settings
export const getSettings = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await getSettingsService();
    sendSuccess(res, settings);
  } catch (error) {
    next(error);
  }
};

export const patchSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await updateSettingsService(req.body);
    sendSuccess(res, settings, "Settings updated successfully", 200, "تم تحديث الإعدادات بنجاح");
  } catch (error) {
    next(error);
  }
};

export const getCoupons = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const coupons = await listCouponsService();
    sendSuccess(res, coupons);
  } catch (error) {
    next(error);
  }
};

export const postCoupon = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const coupon = await createCouponService(req.body);
    sendSuccess(res, coupon, "Coupon created successfully", 201);
  } catch (error) {
    next(error);
  }
};

export const removeCoupon = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await deleteCouponService(req.params.id);
    sendSuccess(res, result, "Coupon deleted successfully");
  } catch (error) {
    next(error);
  }
};
