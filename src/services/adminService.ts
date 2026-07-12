import User from "../models/User.js";
import Payment from "../models/Payment.js";
import DietPlan from "../models/DietPlan.js";
import Food from "../models/Food.js";
import ProfileUpdateRequest from "../models/ProfileUpdateRequest.js";
import Notification from "../models/Notification.js";
import { notifyAdmins } from "./notificationService.js";
import Coupon from "../models/Coupon.js";
import Settings from "../models/Settings.js";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "./cloudinaryService.js";
import { AppError } from "../middleware/errorHandler.js";
import type { AccountStatus } from "../types/express.js";
import { resolveUserPlanType } from "../utils/planType.js";

export const getDashboardStats = async () => {
  const [
    totalUsers,
    totalPayments,
    pendingPayments,
    verifiedPayments,
    rejectedPayments,
    waitingReview,
    planReady,
    waitingPayment,
    paymentConfirmed,
    regularUsers,
    proUsers,
    revenueData,
    recentPayments,
    newUsersThisMonth,
    revenueChartData,
  ] = await Promise.all([
    User.countDocuments({ role: "user" }),
    Payment.countDocuments(),
    Payment.countDocuments({ status: "pending" }),
    Payment.countDocuments({ status: "verified" }),
    Payment.countDocuments({ status: "rejected" }),
    User.countDocuments({ role: "user", accountStatus: "waiting_review" }),
    User.countDocuments({ role: "user", accountStatus: "plan_ready" }),
    User.countDocuments({ role: "user", accountStatus: "waiting_payment" }),
    User.countDocuments({ role: "user", accountStatus: "payment_confirmed" }),
    User.countDocuments({
      role: "user",
      accountStatus: "payment_confirmed",
      planType: "regular",
    }),
    User.countDocuments({
      role: "user",
      accountStatus: "payment_confirmed",
      planType: "pro",
    }),
    Payment.aggregate([
      { $match: { status: "verified" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Payment.find()
      .populate("userId", "name profileImage")
      .sort({ createdAt: -1 })
      .limit(5),
    User.countDocuments({
      role: "user",
      createdAt: {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      },
    }),
    Payment.aggregate([
      { $match: { status: "verified" } },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": -1, "_id.month": -1 } },
      { $limit: 12 },
    ]),
  ]);

  return {
    totalUsers,
    totalPayments,
    pendingPayments,
    verifiedPayments,
    rejectedPayments,
    revenue: revenueData[0]?.total || 0,
    newUsersThisMonth,
    revenueChart: revenueChartData.reverse(),
    recentTransactions: recentPayments.map((p: any) => ({
      id: p._id,
      user: p.userId?.name || "Unknown",
      avatar: p.userId?.profileImage,
      amount: p.amount,
      status: p.status,
      planType: p.planType,
      date: p.createdAt,
    })),
    usersByStatus: {
      waiting_review: waitingReview,
      plan_ready: planReady,
      waiting_payment: waitingPayment,
      payment_confirmed: paymentConfirmed,
    },
    usersByPlan: {
      regular: regularUsers,
      pro: proUsers,
    },
  };
};

export const listFoods = async () => {
  return Food.find().sort({ createdAt: -1 });
};

export const createFood = async (foodData: any, file?: Express.Multer.File) => {
  if (!file) throw new AppError("Food image is required", 400);

  const { url, publicId } = await uploadToCloudinary(
    file.buffer,
    "foods",
    "image",
  );

  // Parse useForGoals if it's a JSON string
  let useForGoals = [];
  if (foodData.useForGoals) {
    try {
      useForGoals = typeof foodData.useForGoals === 'string' 
        ? JSON.parse(foodData.useForGoals) 
        : foodData.useForGoals;
    } catch (e) {
      useForGoals = [];
    }
  }

  return Food.create({
    ...foodData,
    image: url,
    publicId,
    useForGoals,
  });
};

export const updateFood = async (
  id: string,
  foodData: any,
  file?: Express.Multer.File,
) => {
  const food = await Food.findById(id);
  if (!food) throw new AppError("Food item not found", 404);

  let imageData: any = {};
  if (file) {
    if ((food as any).publicId) {
      await deleteFromCloudinary((food as any).publicId);
    }
    const { url, publicId } = await uploadToCloudinary(
      file.buffer,
      "foods",
      "image",
    );
    imageData = { image: url, publicId };
  }

  // Parse useForGoals if it's a JSON string
  let useForGoals;
  if (foodData.useForGoals !== undefined) {
    try {
      useForGoals = typeof foodData.useForGoals === 'string' 
        ? JSON.parse(foodData.useForGoals) 
        : foodData.useForGoals;
    } catch (e) {
      useForGoals = [];
    }
  }

  return Food.findByIdAndUpdate(
    id,
    { ...foodData, ...imageData, ...(useForGoals !== undefined && { useForGoals }) },
    { new: true, runValidators: true },
  );
};

export const deleteFood = async (id: string) => {
  const food = await Food.findById(id);
  if (!food) throw new AppError("Food item not found", 404);

  if ((food as any).publicId) {
    await deleteFromCloudinary((food as any).publicId);
  }

  await food.deleteOne();
  return { success: true };
};

export const listUsers = async (filters: {
  search?: string;
  status?: AccountStatus;
  goal?: string;
  page?: number;
  limit?: number;
}) => {
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = { role: "user" };

  if (filters.status) query.accountStatus = filters.status;
  if (filters.goal) query["questionnaire.goal"] = filters.goal;

  if (filters.search) {
    const searchRegex = new RegExp(filters.search, "i");
    query.$or = [
      { name: searchRegex },
      { email: searchRegex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
  ]);

  const userIds = users.map((u) => u._id);
  const [payments, dietPlans] = await Promise.all([
    Payment.aggregate([
      { $match: { userId: { $in: userIds } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$userId",
          latestPayment: { $first: "$$ROOT" },
        },
      },
    ]),
    DietPlan.find({ userId: { $in: userIds } }),
  ]);

  const paymentMap = new Map(
    payments.map((p) => [p._id.toString(), p.latestPayment]),
  );
  const planMap = new Map(dietPlans.map((p) => [p.userId.toString(), p]));

  const enrichedUsers = users.map((user) => {
    const userJson = user.toJSON();
    return {
      ...userJson,
      planType: resolveUserPlanType(userJson.accountStatus, userJson.planType),
      latestPayment: paymentMap.get(user._id.toString()) || null,
      dietPlan: planMap.get(user._id.toString()) || null,
    };
  });

  return {
    users: enrichedUsers,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

export const getUserById = async (userId: string) => {
  const user = await User.findById(userId).populate("questionnaire.selectedFoods");
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  const [latestPayment, dietPlans, notifications] = await Promise.all([
    Payment.findOne({ userId }).sort({ createdAt: -1 }),
    DietPlan.find({ userId }).sort({ createdAt: -1 }),
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(20),
  ]);

  const userJson = user.toJSON();

  return {
    ...userJson,
    planType: resolveUserPlanType(userJson.accountStatus, userJson.planType),
    latestPayment,
    dietPlan: dietPlans[0] || null,
    dietPlans,
    notifications,
  };
};

export const deleteUser = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  // 1. Delete InBody image from Cloudinary if exists
  if (user.questionnaire?.inBodyPublicId) {
    await deleteFromCloudinary(user.questionnaire.inBodyPublicId);
  }

  // 2. Delete Diet Plans from Cloudinary and DB
  const dietPlans = await DietPlan.find({ userId });
  for (const plan of dietPlans) {
    if (plan.publicId) {
      await deleteFromCloudinary(plan.publicId);
    }
    await plan.deleteOne();
  }

  // 3. Delete Payments (including receipt images)
  const payments = await Payment.find({ userId });
  for (const payment of payments) {
    if (payment.publicId) {
      await deleteFromCloudinary(payment.publicId);
    }
    await payment.deleteOne();
  }

  // 4. Delete Notifications
  await Notification.deleteMany({ userId });

  // 5. Delete Profile Update Requests
  await ProfileUpdateRequest.deleteMany({ userId });

  // 6. Finally delete the user
  await user.deleteOne();

  return { success: true };
};

export const updateUser = async (
  userId: string,
  updates: {
    name?: string;
    isActive?: boolean;
    accountStatus?: AccountStatus;
    planType?: "regular" | "pro" | null;
    "questionnaire.age"?: number;
    "questionnaire.weight"?: number;
    "questionnaire.height"?: number;
    "questionnaire.phone"?: string;
    "questionnaire.goal"?: string;
    "questionnaire.activityLevel"?: string;
    "questionnaire.notes"?: string;
    "questionnaire.bmi"?: number;
    "questionnaire.dailyWaterIntake"?: number;
    "questionnaire.selectedFoods"?: string[];
  },
  adminId: string,
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  const oldStatus = user.accountStatus;
  const newStatus = updates.accountStatus;

  // Flatten the updates and skip invalid/empty values for questionnaire fields
  const updateData: any = {};
  Object.keys(updates).forEach((key) => {
    const value = (updates as any)[key];

    if (key === "planType" && (value === "" || value === null || value === undefined)) {
      updateData[key] = null;
      return;
    }
    
    // Skip falsy values for questionnaire fields that have schema constraints (min: 1, etc.)
    if (key.startsWith("questionnaire.")) {
      if (value === "" || value === 0 || value === null || value === undefined) {
        return;
      }
    }
    
    updateData[key] = value;
  });

  const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser) throw new AppError("User not found", 404);

  if (newStatus === "payment_confirmed" && oldStatus !== "payment_confirmed") {
    await Notification.create({
      userId,
      title: "Payment Confirmed",
      titleAr: "تم تأكيد الدفع",
      message: "Your payment has been confirmed! Your nutrition plan is now unlocked.",
      messageAr: "تم تأكيد عملية الدفع! تم فتح خطتك الغذائية الآن.",
      type: "payment",
      sentBy: adminId as any,
    });

    await notifyAdmins({
      title: "Payment Confirmed",
      titleAr: "تأكيد عملية دفع",
      message: `Payment confirmed for user ${updatedUser.name}.`,
      messageAr: `تم تأكيد الدفع للمستخدم ${updatedUser.name}.`,
      type: "payment",
      sentBy: adminId,
    });

    const dietPlan = await DietPlan.findOne({ userId });
    if (dietPlan) {
      dietPlan.isVisible = true;
      await dietPlan.save();
    }
  }

  return updatedUser;
};

export const setQuestionnaireEditable = async (
  userId: string,
  isEditable: boolean,
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);

  user.questionnaire.isEditable = isEditable;
  await user.save();
  return user;
};

export const listProfileUpdateRequests = async () => {
  return ProfileUpdateRequest.find({ status: "pending" })
    .populate("userId", "name email profileImage")
    .sort({ createdAt: -1 });
};

export const reviewProfileRequest = async (
  requestId: string,
  status: "approved" | "rejected",
  adminComment?: string,
) => {
  const request = await ProfileUpdateRequest.findById(requestId);
  if (!request) throw new AppError("Request not found", 404, "الطلب غير موجود");

  request.status = status;
  request.adminComment = adminComment;
  await request.save();

  if (status === "approved") {
    const user = await User.findById(request.userId);
    if (user) {
      const allowedKeys = [
        "age",
        "weight",
        "height",
        "goal",
        "activityLevel",
        "mealsPerDay",
        "canHandleMealsPerDay",
        "phone",
        "notes",
        "pregnancyOrBreastfeeding",
        "previousSurgeries",
        "chronicDiseases",
        "healthIssuesOrMedications",
        "supplements",
        "canTakeSupplements",
        "bmi",
        "dailyWaterIntake",
      ] as const;

      const raw = request.newData as Record<string, unknown>;
      const questionnaire = user.questionnaire as unknown as Record<string, unknown>;
      for (const key of allowedKeys) {
        if (raw[key] !== undefined) {
          questionnaire[key] = raw[key];
        }
      }

      if (raw.selectedFoodIds !== undefined) {
        user.questionnaire.selectedFoods = raw.selectedFoodIds as unknown as typeof user.questionnaire.selectedFoods;
      }

      await user.save();
    }
  }

  // Notify user
  await Notification.create({
    userId: request.userId,
    title:
      status === "approved"
        ? "Profile Update Approved"
        : "Profile Update Rejected",
    titleAr: status === "approved" ? "تم قبول تعديل البيانات" : "تم رفض تعديل البيانات",
    message:
      status === "approved"
        ? "Your profile update request has been approved and your data has been updated."
        : `Your profile update request was rejected. ${adminComment || ""}`,
    messageAr:
      status === "approved"
        ? "تمت الموافقة على طلب تحديث ملفك الشخصي وتحديث بياناتك بنجاح."
        : `تم رفض طلب تحديث ملفك الشخصي. ${adminComment || ""}`,
    type: "profile",
  });

  return request;
};

export const uploadDietPlan = async (
  userId: string,
  adminId: string,
  file: Express.Multer.File,
) => {
  const user = await User.findById(userId);
  if (!user || user.role !== "user") {
    throw new AppError("User not found", 404, "المستخدم غير موجود");
  }

  const isPaid = user.accountStatus === "payment_confirmed";

  const { url, publicId } = await uploadToCloudinary(
    file.buffer,
    "diet-plans",
    "raw",
  );

  const dietPlan = await DietPlan.create({
    userId,
    pdfUrl: url,
    publicId,
    fileName: file.originalname,
    uploadedBy: adminId,
    isVisible: isPaid,
  });

  if (!isPaid) {
    user.accountStatus = "plan_ready";
    await user.save();

    await Notification.create({
      userId,
      title: "Nutrition Plan Ready",
      titleAr: "خطتك الغذائية جاهزة",
      message: "Your nutrition plan is ready! Please complete payment to access it.",
      messageAr: "خطتك الغذائية جاهزة! يرجى إتمام الدفع للوصول إليها.",
      type: "profile",
      sentBy: adminId as any,
    });
  } else {
    await Notification.create({
      userId,
      title: "Nutrition Plan Updated",
      titleAr: "تم تحديث خطتك الغذائية",
      message: "Your nutrition plan has been updated with a new file. You can view it now.",
      messageAr: "تم تحديث خطتك الغذائية بملف جديد. يمكنك مشاهدتها الآن.",
      type: "profile",
      sentBy: adminId as any,
    });
  }

  return dietPlan;
};

export const deleteDietPlan = async (planId: string, adminId: string) => {
  const dietPlan = await DietPlan.findById(planId);
  if (!dietPlan) throw new AppError("Diet plan not found", 404);

  if (dietPlan.publicId) {
    await deleteFromCloudinary(dietPlan.publicId);
  }

  const targetUserId = dietPlan.userId.toString();
  await dietPlan.deleteOne();

  await Notification.create({
    userId: targetUserId,
    message: "One of your nutrition plans was removed by admin.",
    messageAr: "تم حذف إحدى خططك الغذائية بواسطة الإدارة.",
    sentBy: adminId as any,
    type: "system",
  });

  const remainingPlans = await DietPlan.countDocuments({ userId: targetUserId });
  if (remainingPlans === 0) {
    await User.findByIdAndUpdate(targetUserId, { accountStatus: "waiting_review" });
  }

  return { success: true };
};

export const getSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({ 
      regularPackagePrice: 500,
      proPackagePrice: 1000 
    });
  }
  return settings;
};

export const updateSettings = async (data: { regularPackagePrice: number, proPackagePrice: number }) => {
  let settings = await Settings.findOne();
  if (settings) {
    settings.regularPackagePrice = data.regularPackagePrice;
    settings.proPackagePrice = data.proPackagePrice;
    await settings.save();
  } else {
    settings = await Settings.create(data);
  }
  return settings;
};

export const listCoupons = async () => {
  return Coupon.find().sort({ createdAt: -1 });
};

export const createCoupon = async (couponData: {
  code: string;
  discountPercentage: number;
  maxUsage?: number;
}) => {
  const existing = await Coupon.findOne({ code: couponData.code.toUpperCase() });
  if (existing) throw new AppError("Coupon code already exists", 400);

  return Coupon.create({
    ...couponData,
    code: couponData.code.toUpperCase(),
  });
};

export const deleteCoupon = async (id: string) => {
  const coupon = await Coupon.findById(id);
  if (!coupon) throw new AppError("Coupon not found", 404);
  await coupon.deleteOne();
  return { success: true };
};

export const setPlanVisibility = async (
  userId: string,
  isVisible: boolean,
) => {
  const dietPlan = await DietPlan.findOne({ userId }).sort({ createdAt: -1 });
  if (!dietPlan) throw new AppError("Diet plan not found for this user", 404);

  dietPlan.isVisible = isVisible;
  await dietPlan.save();

  if (isVisible) {
    const user = await User.findById(userId);
    const isPaymentConfirmed = user?.accountStatus === "payment_confirmed";
    
    await Notification.create({
      userId,
      message: isPaymentConfirmed 
        ? "Your nutrition plan is now open! Enjoy your journey and stay healthy." 
        : "Your nutrition plan is now available after payment confirmation.",
      messageAr: isPaymentConfirmed 
        ? "تم فتح خطتك الغذائية بنجاح! استمتع برحلتك الصحية ودمت بصحة جيدة." 
        : "خطتك الغذائية متاحة الآن بعد تأكيد الدفع.",
    });
  }

  return dietPlan;
};
