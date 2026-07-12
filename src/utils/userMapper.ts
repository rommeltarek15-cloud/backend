import type { IUser } from "../models/User.js";
import type { IDietPlan } from "../models/DietPlan.js";
import type { IPayment } from "../models/Payment.js";
import { resolveUserPlanType } from "./planType.js";

export const mapUserProfile = (
  user: IUser,
  extras?: {
    dietPlan?: IDietPlan | null;
    latestPayment?: IPayment | null;
    unreadNotifications?: number;
  },
) => {
  const userObj = user.toObject ? user.toObject() : user;

  return {
    _id: userObj._id,
    name: userObj.name,
    email: userObj.email,
    role: userObj.role,
    profileImage: userObj.profileImage,
    preferredLanguage: userObj.preferredLanguage,
    authProvider: userObj.authProvider,
    accountStatus: userObj.accountStatus,
    planType: resolveUserPlanType(userObj.accountStatus, userObj.planType),
    questionnaire: userObj.questionnaire,
    isActive: userObj.isActive,
    lastLogin: userObj.lastLogin,
    hasSeenTutorial: userObj.hasSeenTutorial,
    createdAt: userObj.createdAt,
    updatedAt: userObj.updatedAt,
    dietPlan: extras?.dietPlan
      ? {
          pdfUrl: extras.dietPlan.isVisible ? extras.dietPlan.pdfUrl : null,
          isVisible: extras.dietPlan.isVisible,
          hasPlan: Boolean(extras.dietPlan.pdfUrl),
          updatedAt: extras.dietPlan.updatedAt,
        }
      : { pdfUrl: null, isVisible: false, hasPlan: false },
    payment: extras?.latestPayment
      ? {
          _id: extras.latestPayment._id,
          status: extras.latestPayment.status,
          receiptImage: extras.latestPayment.receiptImage,
          rejectionReason: extras.latestPayment.rejectionReason,
          createdAt: extras.latestPayment.createdAt,
        }
      : null,
    unreadNotifications: extras?.unreadNotifications ?? 0,
    canAccessPlan:
      user.accountStatus === "payment_confirmed" &&
      Boolean(extras?.dietPlan?.isVisible && extras?.dietPlan?.pdfUrl),
  };
};
