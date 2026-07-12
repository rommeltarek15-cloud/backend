import express from "express";
import {
  dashboardStats,
  getUsers,
  getUser,
  patchUser,
  removeUser,
  toggleQuestionnaireEdit,
  uploadPlan,
  removePlan,
  updatePlanVisibility,
  getFoods,
  postFood,
  patchFood,
  removeFood,
  getSettings,
  patchSettings,
  getCoupons,
  postCoupon,
  removeCoupon,
  getProfileUpdateRequests,
  reviewProfileUpdateRequest,
} from "../controllers/adminController.js";
import {
  reviewPaymentByAdmin,
  getAllPayments,
} from "../controllers/paymentController.js";
import {
  createNotification,
  broadcast,
  adminListNotifications,
  adminMarkAllRead,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";
import { adminOnly } from "../middleware/role.js";
import { uploadPdf, uploadReceipt } from "../config/multer.js";
import {
  validateUserQuery,
  validatePaymentQuery,
  validateMongoIdParam,
  validateUserStatus,
  validateQuestionnaireEdit,
  validateAdminUserUpdate,
  validateNotification,
  validateBroadcastNotification,
  validatePaymentReview,
  validatePlanVisibility,
  validateSettings,
  validateCoupon,
} from "../middleware/validation.js";

const router = express.Router();

router.use(protect, adminOnly);

// Dashboard
router.get("/dashboard/stats", dashboardStats);

// Food Management
router.get("/foods", getFoods);
router.post("/foods", uploadReceipt.single("image"), postFood);
router.patch("/foods/:id", ...validateMongoIdParam("id"), uploadReceipt.single("image"), patchFood);
router.delete("/foods/:id", ...validateMongoIdParam("id"), removeFood);

// Users
router.get("/users", validateUserQuery, getUsers);
router.get("/users/:id", ...validateMongoIdParam("id"), getUser);
router.patch("/users/:id", ...validateMongoIdParam("id"), validateAdminUserUpdate, patchUser);
router.delete("/users/:id", ...validateMongoIdParam("id"), removeUser);
router.patch(
  "/users/:id/status",
  ...validateMongoIdParam("id"),
  validateUserStatus,
  patchUser,
);
router.patch(
  "/users/:id/questionnaire-edit",
  ...validateMongoIdParam("id"),
  validateQuestionnaireEdit,
  toggleQuestionnaireEdit,
);

// Diet plans
router.post(
  "/upload-plan/:userId",
  ...validateMongoIdParam("userId"),
  uploadPdf.single("plan"),
  uploadPlan,
);
router.patch(
  "/plan/:userId/visibility",
  ...validateMongoIdParam("userId"),
  validatePlanVisibility,
  updatePlanVisibility,
);
router.delete("/plans/:planId", ...validateMongoIdParam("planId"), removePlan);

// Payments
router.get("/payments", validatePaymentQuery, getAllPayments);
router.patch(
  "/payments/:id",
  ...validateMongoIdParam("id"),
  validatePaymentReview,
  reviewPaymentByAdmin,
);

// Notifications
router.get("/notifications", adminListNotifications);
router.patch("/notifications/mark-all-read", adminMarkAllRead);
router.post("/notifications", validateNotification, createNotification);
router.post(
  "/notifications/broadcast",
  validateBroadcastNotification,
  broadcast,
);

// Settings
router.get("/settings", getSettings);
router.patch("/settings", validateSettings, patchSettings);

// Coupons
router.get("/coupons", getCoupons);
router.post("/coupons", validateCoupon, postCoupon);
router.delete("/coupons/:id", ...validateMongoIdParam("id"), removeCoupon);

// Profile Update Requests
router.get("/profile-update-requests", getProfileUpdateRequests);
router.patch(
  "/profile-update-requests/:id",
  ...validateMongoIdParam("id"),
  reviewProfileUpdateRequest,
);

export default router;
