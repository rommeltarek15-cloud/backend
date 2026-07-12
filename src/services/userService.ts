import mongoose from "mongoose";
import User from "../models/User.js";
import DietPlan from "../models/DietPlan.js";
import Payment from "../models/Payment.js";
import Notification from "../models/Notification.js";
import { notifyAdmins } from "./notificationService.js";
import Food from "../models/Food.js";
import ProfileUpdateRequest from "../models/ProfileUpdateRequest.js";
import { mapUserProfile } from "../utils/userMapper.js";
import { AppError } from "../middleware/errorHandler.js";
import type { GoalType, ActivityLevel } from "../types/express.js";

export const getUserDashboard = async (userId: string) => {
  const user = await User.findById(userId).populate("questionnaire.selectedFoods");
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  const [dietPlans, latestPayment, unreadNotifications] = await Promise.all([
    DietPlan.find({ userId }).sort({ createdAt: -1 }),
    Payment.findOne({ userId }).sort({ createdAt: -1 }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  const profile = mapUserProfile(user, {
    dietPlan: dietPlans[0] || null,
    latestPayment,
    unreadNotifications,
  });

  return {
    ...profile,
    pendingUpdate: await ProfileUpdateRequest.findOne({ userId, status: "pending" }),
    dietPlans: dietPlans.map((plan) => ({
      _id: plan._id,
      fileName: plan.fileName,
      updatedAt: plan.updatedAt,
      isVisible: plan.isVisible,
      pdfUrl:
        user.accountStatus === "payment_confirmed" && plan.isVisible
          ? plan.pdfUrl
          : null,
      hasPlan: Boolean(plan._id),
    })),
  };
};

export const saveQuestionnaire = async (
  userId: string,
  data: {
    age: number;
    weight: number;
    height: number;
    gender: "male" | "female";
    activityLevel: ActivityLevel;
    goal: GoalType;
    mealsPerDay: number;
    canHandleMealsPerDay: 3 | 4;
    previousSurgeries: { has: boolean; details: string };
    chronicDiseases: { has: boolean; details: string };
    healthIssuesOrMedications: { has: boolean; details: string };
    supplements: { has: boolean; details: string };
    canTakeSupplements: boolean;
    pregnancyOrBreastfeeding?: string;
    notes?: string;
    phone: string;
    selectedFoods: string[];
    isCompleted?: boolean;
    bmi?: number;
    dailyWaterIntake?: number;
    inBodyImage?: string;
    inBodyPublicId?: string;
  },
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  // Let's assume the controller passes the calculated values, but if the admin provides them, they should persist.

  if (
    user.role !== "admin" &&
    user.questionnaire.isCompleted &&
    !user.questionnaire.isEditable
  ) {
    throw new AppError("Questionnaire cannot be modified once completed", 403, "لا يمكن تعديل الاستبيان بعد اكتماله");
  }

  // Calculate BMI if not provided or if not admin
  let bmi = data.bmi;
  if (bmi === undefined) {
    const heightInMeters = data.height / 100;
    bmi = Number((data.weight / (heightInMeters * heightInMeters)).toFixed(1));
  }

  // Calculate Daily Water Intake (Scientific Formula: U.S. National Academies)
  // Base: ~30-35ml per kg of body weight
  // Adjustments for Activity, Climate (assumed moderate), and Gender
  let dailyWaterIntake = data.dailyWaterIntake;
  if (dailyWaterIntake === undefined) {
    let baseWater = data.weight * 0.033; // 33ml per kg

    // Activity adjustments (adds based on typical sweat loss)
    const activityAdditions = {
      sedentary: 0,
      light: 0.3,
      moderate: 0.5,
      active: 0.8,
      very_active: 1.2,
    };
    baseWater += activityAdditions[data.activityLevel] || 0;

    // Gender adjustments (physiological differences)
    if (data.gender === "male") baseWater += 0.4;

    // Age adjustments (older adults need slightly less but more consistent, younger need more)
    if (data.age < 30) baseWater += 0.2;
    if (data.age > 55) baseWater -= 0.2;

    dailyWaterIntake = Number(baseWater.toFixed(1));
  }

  const updatedQuestionnaire = {
    ...user.questionnaire,
    ...data,
    bmi,
    dailyWaterIntake,
    selectedFoods: data.selectedFoods
      ? data.selectedFoods.map((id) => new mongoose.Types.ObjectId(id))
      : user.questionnaire.selectedFoods,
    isCompleted: Boolean(user.questionnaire.isCompleted || data.isCompleted),
    isEditable:
      user.role === "admin"
        ? user.questionnaire.isEditable
        : data.isCompleted
          ? false
          : user.questionnaire.isEditable,
    submittedAt: new Date(),
  };

  user.questionnaire = updatedQuestionnaire;

  if (data.isCompleted && user.accountStatus !== "plan_ready" && user.accountStatus !== "payment_confirmed") {
    user.accountStatus = "waiting_review";

    await notifyAdmins({
      message: `User ${user.name} has completed the questionnaire.`,
      messageAr: `قام المستخدم ${user.name} بإكمال الاستبيان.`,
      type: "profile",
    });
  }

  await user.save();
  
  await user.populate("questionnaire.selectedFoods");
  
  return mapUserProfile(user);
};

export const markTutorialAsSeen = async (userId: string) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { hasSeenTutorial: true },
    { new: true },
  );
  if (!user) throw new AppError("User not found", 404);
  return { success: true };
};

export const getAllFoods = async () => {
  const foods = await Food.find({ isAvailable: true });
  return foods;
};

export const getUserPlan = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);

  const dietPlans = await DietPlan.find({ userId }).sort({ createdAt: -1 });
  if (!dietPlans.length) {
    throw new AppError("No nutrition plan available yet", 404);
  }
  const latestPlan = dietPlans[0];

  const latestPayment = await Payment.findOne({
    userId,
    status: "verified",
  }).sort({ createdAt: -1 });

  const canAccess =
    user.accountStatus === "payment_confirmed" &&
    latestPlan.isVisible &&
    Boolean(latestPayment);

  if (!canAccess) {
    return {
      locked: true,
      message:
        user.accountStatus !== "payment_confirmed"
          ? "Payment must be confirmed to access your plan"
          : "Your plan is not yet available for download",
      hasPlan: Boolean(latestPlan.pdfUrl),
      isVisible: latestPlan.isVisible,
      accountStatus: user.accountStatus,
      plans: dietPlans.map((plan) => ({
        _id: plan._id,
        fileName: plan.fileName,
        updatedAt: plan.updatedAt,
        isVisible: plan.isVisible,
        hasPlan: Boolean(plan.pdfUrl),
      })),
    };
  }

  return {
    locked: false,
    pdfUrl: latestPlan.pdfUrl,
    fileName: latestPlan.fileName,
    updatedAt: latestPlan.updatedAt,
    plans: dietPlans.map((plan) => ({
      _id: plan._id,
      fileName: plan.fileName,
      updatedAt: plan.updatedAt,
      isVisible: plan.isVisible,
      pdfUrl: plan.isVisible ? plan.pdfUrl : null,
      hasPlan: Boolean(plan.pdfUrl),
    })),
  };
};

export const updatePreferredLanguage = async (
  userId: string,
  preferredLanguage: "en" | "ar",
) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { preferredLanguage },
    { new: true, runValidators: true },
  );

  if (!user) throw new AppError("User not found", 404);
  return {
    _id: user._id,
    preferredLanguage: user.preferredLanguage,
  };
};

export const createProfileUpdateRequest = async (userId: string, newData: any) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  // Check if there is already a pending request
  const existingRequest = await ProfileUpdateRequest.findOne({
    userId,
    status: "pending",
  });
  if (existingRequest) {
    throw new AppError("You already have a pending update request", 400, "لديك بالفعل طلب تعديل قيد المراجعة");
  }

  const request = await ProfileUpdateRequest.create({
    userId,
    newData,
    status: "pending",
  });

  await notifyAdmins({
    title: "New Profile Update Request",
    titleAr: "طلب تعديل ملف شخصي جديد",
    message: `User ${user.name} has requested to update their profile information.`,
    messageAr: `طلب المستخدم ${user.name} تحديث بيانات ملفه الشخصي.`,
    type: "profile",
  });

  return request;
};
