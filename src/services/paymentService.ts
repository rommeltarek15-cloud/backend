import Payment, { IPayment } from "../models/Payment.js";
import User from "../models/User.js";
import DietPlan from "../models/DietPlan.js";
import Coupon from "../models/Coupon.js";
import Notification, { INotification } from "../models/Notification.js";
import { notifyAdmins } from "./notificationService.js";
import Settings from "../models/Settings.js";
import { uploadToCloudinary } from "./cloudinaryService.js";
import { AppError } from "../middleware/errorHandler.js";
import type { PaymentStatus } from "../types/express.js";

const getPrices = async () => {
  const settings = await Settings.findOne();
  return {
    regular: settings?.regularPackagePrice || 500,
    pro: settings?.proPackagePrice || 1000,
  };
};

export const validateCoupon = async (code: string) => {
  if (!code) throw new AppError("Coupon code is required", 400);

  const coupon = await Coupon.findOne({
    code: code.toUpperCase(),
    isActive: true,
  });

  if (!coupon) throw new AppError("Invalid or inactive coupon code", 400);

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    coupon.isActive = false;
    await coupon.save();
    throw new AppError("Coupon code has expired", 400);
  }

  if (coupon.maxUsage && coupon.usageCount >= coupon.maxUsage) {
    coupon.isActive = false;
    await coupon.save();
    throw new AppError("Coupon code usage limit reached", 400);
  }

  return coupon;
};

export const uploadPaymentReceipt = async (
  userId: string,
  file: Express.Multer.File,
  couponCode?: string,
  planType: "regular" | "pro" = "pro",
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  if (!file) throw new AppError("Payment receipt is required", 400, "إيصال الدفع مطلوب");

  const pendingPayment = await Payment.findOne({
    userId,
    status: "pending",
  });

  if (pendingPayment) {
    throw new AppError(
      "You already have a pending payment. Please wait for admin review.",
      400,
    );
  }

  const prices = await getPrices();
  const basePrice = planType === "regular" ? prices.regular : prices.pro;
  let finalAmount = basePrice;
  let discountAmount = 0;
  let validCoupon = null;

  if (couponCode) {
    validCoupon = await validateCoupon(couponCode);
    discountAmount = (basePrice * validCoupon.discountPercentage) / 100;
    finalAmount = basePrice - discountAmount;
  }

  const { url, publicId } = await uploadToCloudinary(
    file.buffer,
    "receipts",
    "image",
  );

  const payment = await Payment.create({
    userId,
    receiptImage: url,
    publicId,
    amount: finalAmount,
    originalAmount: basePrice,
    discountAmount,
    couponCode: validCoupon?.code,
    planType,
    status: "pending",
  });

  user.accountStatus = "waiting_payment";
  await user.save();

  await Notification.create({
    userId: user._id,
    title: "Payment Receipt Received",
    titleAr: "تم استلام إيصال الدفع",
    message: `Your payment receipt for ${finalAmount} EGP has been received and is under review.`,
    messageAr: `تم استلام إيصال الدفع الخاص بك بمبلغ ${finalAmount} جنيه وهو قيد المراجعة.`,
    type: "payment",
  });

  await notifyAdmins({
    title: "New Payment Receipt",
    titleAr: "إيصال دفع جديد",
    message: `New payment receipt uploaded by ${user.name} for review.`,
    messageAr: `تم رفع إيصال دفع جديد من قبل ${user.name} للمراجعة.`,
    type: "payment",
  });

  return payment;
};

export const getPaymentStatus = async (userId: string) => {
  const [payments, user, prices] = await Promise.all([
    Payment.find({ userId }).sort({ createdAt: -1 }).limit(10),
    User.findById(userId).select("accountStatus"),
    getPrices(),
  ]);

  return {
    accountStatus: user?.accountStatus,
    payments,
    latest: payments[0] || null,
    prices,
  };
};

export const reviewPayment = async (
  paymentId: string,
  adminId: string,
  status: Extract<PaymentStatus, "verified" | "rejected">,
  rejectionReason?: string,
) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw new AppError("Payment not found", 404, "عملية الدفع غير موجودة");

  if (payment.status !== "pending") {
    throw new AppError("Payment has already been reviewed", 400, "تمت مراجعة عملية الدفع هذه بالفعل");
  }

  payment.status = status;
  payment.reviewedBy = adminId as unknown as IPayment["reviewedBy"];
  payment.reviewedAt = new Date();
  if (status === "rejected" && rejectionReason) {
    payment.rejectionReason = rejectionReason;
  }

  await payment.save();

  const user = await User.findById(payment.userId);
  if (!user) throw new AppError("User not found", 404, "المستخدم غير موجود");

  if (payment.couponCode) {
    const coupon = await Coupon.findOne({
      code: payment.couponCode.toUpperCase(),
    });
    if (coupon) {
      if (status === "verified") {
        coupon.usageCount += 1;
        if (coupon.maxUsage && coupon.usageCount >= coupon.maxUsage) {
          coupon.isActive = false;
        }
        await coupon.save();
      }
    }
  }

  if (status === "verified") {
    user.accountStatus = "payment_confirmed";
    user.planType = payment.planType;
    await Notification.create({
      userId: user._id,
      title: "Payment Confirmed",
      titleAr: "تم تأكيد الدفع",
      message: "Your payment has been confirmed. You can now access your nutrition plan.",
      messageAr: "تم تأكيد الدفع. يمكنك الآن الوصول إلى خطتك الغذائية.",
      type: "payment",
      sentBy: adminId as unknown as INotification["sentBy"],
    });

    const dietPlan = await DietPlan.findOne({ userId: user._id }).sort({ createdAt: -1 });
    if (dietPlan) {
      dietPlan.isVisible = true;
      await dietPlan.save();
    }
  } else {
    user.accountStatus = "plan_ready";
    await Notification.create({
      userId: user._id,
      title: "Payment Rejected",
      titleAr: "تم رفض الدفع",
      message:
        rejectionReason ||
        "Your payment was rejected. Please upload a valid receipt.",
      messageAr:
        rejectionReason ||
        "تم رفض الدفع. يرجى رفع إيصال صالح.",
      type: "payment",
      sentBy: adminId as unknown as INotification["sentBy"],
    });
  }

  await user.save();

  await notifyAdmins({
    title: "Payment Reviewed",
    titleAr: "تمت مراجعة عملية دفع",
    message: `Payment ${status} for user ${user.name} by admin.`,
    messageAr: `تم ${status === 'verified' ? 'تأكيد' : 'رفض'} الدفع للمستخدم ${user.name} من قبل المسؤول.`,
    type: "payment",
    sentBy: adminId,
  });

  return { payment, user: { accountStatus: user.accountStatus } };
};

export const listPayments = async (filters: {
  status?: PaymentStatus;
  page?: number;
  limit?: number;
}) => {
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = {};
  if (filters.status) query.status = filters.status;

  const [payments, total] = await Promise.all([
    Payment.find(query)
      .populate("userId", "name email profileImage accountStatus")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(query),
  ]);

  return {
    payments,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};
