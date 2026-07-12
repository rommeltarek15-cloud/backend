import { Request, Response, NextFunction } from "express";
import { body, param, query, validationResult } from "express-validator";
import { GOALS } from "../utils/validators.js";

const handleValidation = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.error("Validation failed for", req.originalUrl, errors.array());
    res.status(400).json({
      success: false,
      message: "Validation failed",
      messageAr: "فشل التحقق من البيانات المدخلة",
      errors: errors.array(),
    });
    return;
  }
  next();
};

export const validateRegister = [
  body("name")
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 50 })
    .trim(),
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  body("preferredLanguage")
    .optional()
    .isIn(["en", "ar"])
    .withMessage("Language must be en or ar"),
  handleValidation,
];

export const validateLogin = [
  body("email").isEmail().normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
  handleValidation,
];

export const validateForgotPassword = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  handleValidation,
];

export const validateResetPassword = [
  body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
  body("otp")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits")
    .isNumeric()
    .withMessage("OTP must contain only numbers"),
  body("newPassword")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  handleValidation,
];

const requireDetailWhenHas = (
  field: string,
  label: string,
) =>
  body(field).custom((value) => {
    if (!value || typeof value !== "object") {
      throw new Error(`${label} must be an object`);
    }
    if (typeof value.has !== "boolean") {
      throw new Error(`${label}.has must be a boolean`);
    }
    if (value.has && !String(value.details || "").trim()) {
      throw new Error(`${label} details are required when marked as yes`);
    }
    return true;
  });

export const validateQuestionnaire = [
  body("age")
    .isInt({ min: 1, max: 120 })
    .withMessage("Age must be between 1 and 120"),
  body("weight")
    .isFloat({ min: 20, max: 500 })
    .withMessage("Weight must be between 20 and 500 kg"),
  body("height")
    .isFloat({ min: 50, max: 300 })
    .withMessage("Height must be between 50 and 300 cm"),
  body("gender")
    .isIn(["male", "female"])
    .withMessage("Gender must be male or female"),
  body("activityLevel")
    .isIn(["sedentary", "light", "moderate", "active", "very_active"])
    .withMessage("Invalid activity level"),
  body("goal")
    .isIn(GOALS)
    .withMessage("Goal must be gain_muscle, lose_weight, or maintain_weight"),
  body("phone")
    .isString()
    .trim()
    .isLength({ min: 8, max: 20 })
    .withMessage("Phone number must be between 8 and 20 characters")
    .matches(/^[\d+\-\s()]+$/)
    .withMessage("Valid phone number is required"),
  body("mealsPerDay")
    .isInt({ min: 1, max: 8 })
    .withMessage("Meals per day must be between 1 and 8"),
  body("canHandleMealsPerDay")
    .isIn([3, 4])
    .withMessage("Can handle meals per day must be 3 or 4"),
  body("canTakeSupplements")
    .isBoolean()
    .withMessage("canTakeSupplements must be a boolean"),
  requireDetailWhenHas("previousSurgeries", "previousSurgeries"),
  requireDetailWhenHas("chronicDiseases", "chronicDiseases"),
  requireDetailWhenHas("healthIssuesOrMedications", "healthIssuesOrMedications"),
  requireDetailWhenHas("supplements", "supplements"),
  body("selectedFoods")
    .custom((value, { req }) => {
      if (req.body.isCompleted && (!Array.isArray(value) || value.length === 0)) {
        throw new Error("At least one food must be selected when completing the questionnaire");
      }
      if (value && !Array.isArray(value)) {
        throw new Error("selectedFoods must be an array");
      }
      return true;
    }),
  body("selectedFoods.*").optional().isMongoId().withMessage("Invalid food id"),
  body("notes").optional().isString().trim().isLength({ max: 2000 }),
  body("pregnancyOrBreastfeeding")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 }),
  body().custom((value) => {
    if (
      value.gender === "female" &&
      !String(value.pregnancyOrBreastfeeding || "").trim()
    ) {
      throw new Error(
        "Pregnancy/breastfeeding status is required for female users",
      );
    }
    return true;
  }),
  handleValidation,
];

export const validateLanguage = [
  body("preferredLanguage")
    .isIn(["en", "ar"])
    .withMessage("Language must be en or ar"),
  handleValidation,
];

export const validateNotification = [
  body("userId").isMongoId().withMessage("Valid userId is required"),
  body("message").notEmpty().isLength({ max: 1000 }).trim(),
  body("messageAr").optional().isLength({ max: 1000 }).trim(),
  handleValidation,
];

export const validateBroadcastNotification = [
  body("message").notEmpty().isLength({ max: 1000 }).trim(),
  body("messageAr").optional().isLength({ max: 1000 }).trim(),
  body("userIds").optional().isArray(),
  body("userIds.*").optional().isMongoId(),
  handleValidation,
];

export const validatePaymentReview = [
  body("status")
    .isIn(["verified", "rejected"])
    .withMessage("Status must be verified or rejected"),
  body("rejectionReason")
    .optional()
    .isLength({ max: 500 })
    .trim(),
  handleValidation,
];

export const validateUserStatus = [
  body("accountStatus")
    .isIn([
      "waiting_review",
      "plan_ready",
      "waiting_payment",
      "payment_confirmed",
    ])
    .withMessage("Invalid account status"),
  handleValidation,
];

export const validateQuestionnaireEdit = [
  body("isEditable").isBoolean().withMessage("isEditable must be a boolean"),
  handleValidation,
];

export const validateAdminUserUpdate = [
  body().custom((value) => {
    const allowedKeys = new Set([
      "name",
      "isActive",
      "accountStatus",
      "planType",
      "questionnaire.age",
      "questionnaire.weight",
      "questionnaire.height",
      "questionnaire.phone",
      "questionnaire.goal",
      "questionnaire.activityLevel",
      "questionnaire.notes",
      "questionnaire.selectedFoods",
      "questionnaire.gender",
      "questionnaire.pregnancyOrBreastfeeding",
      "questionnaire.mealsPerDay",
      "questionnaire.canHandleMealsPerDay",
      "questionnaire.previousSurgeries",
      "questionnaire.chronicDiseases",
      "questionnaire.healthIssuesOrMedications",
      "questionnaire.supplements",
      "questionnaire.canTakeSupplements",
      "questionnaire.inBodyImage",
      "questionnaire.inBodyPublicId",
      "questionnaire.bmi",
      "questionnaire.dailyWaterIntake",
    ]);
    const keys = Object.keys(value || {});
    const invalidKeys = keys.filter((k) => !allowedKeys.has(k));
    if (invalidKeys.length) {
      throw new Error(`Unsupported fields: ${invalidKeys.join(", ")}`);
    }
    return true;
  }),
  body("name").optional().isString().trim().isLength({ min: 2, max: 80 }),
  body("isActive").optional().isBoolean(),
  body("accountStatus")
    .optional()
    .isIn(["waiting_review", "plan_ready", "waiting_payment", "payment_confirmed"]),
  body("planType")
    .optional({ nullable: true })
    .custom((value) =>
      value === "" || value === null || value === undefined || value === "regular" || value === "pro",
    )
    .customSanitizer((value) => (value === "" ? null : value)),
  body("questionnaire.age").optional({ checkFalsy: true }).isInt({ min: 1, max: 120 }),
  body("questionnaire.weight").optional({ checkFalsy: true }).isFloat({ min: 1, max: 500 }),
  body("questionnaire.height").optional({ checkFalsy: true }).isFloat({ min: 1, max: 300 }),
  body("questionnaire.phone").optional({ checkFalsy: true }).isString().trim().isLength({ min: 5, max: 30 }),
  body("questionnaire.goal").optional({ checkFalsy: true }).isIn(GOALS),
  body("questionnaire.activityLevel")
    .optional({ checkFalsy: true })
    .isIn(["sedentary", "light", "moderate", "active", "very_active"]),
  body("questionnaire.notes").optional({ checkFalsy: true }).isString().trim().isLength({ max: 2000 }),
  body("questionnaire.selectedFoods").optional().isArray(),
  body("questionnaire.selectedFoods.*").optional().isMongoId(),
  body("questionnaire.gender").optional({ checkFalsy: true }).isIn(["male", "female"]),
  body("questionnaire.pregnancyOrBreastfeeding").optional({ checkFalsy: true }).isString().trim(),
  body("questionnaire.mealsPerDay").optional({ checkFalsy: true }).isInt({ min: 1, max: 10 }),
  body("questionnaire.canHandleMealsPerDay").optional({ checkFalsy: true }).isIn([3, 4]),
  body("questionnaire.previousSurgeries").optional().isObject(),
  body("questionnaire.chronicDiseases").optional().isObject(),
  body("questionnaire.healthIssuesOrMedications").optional().isObject(),
  body("questionnaire.supplements").optional().isObject(),
  body("questionnaire.canTakeSupplements").optional().isBoolean(),
  body("questionnaire.inBodyImage").optional().isString(),
  body("questionnaire.inBodyPublicId").optional().isString(),
  body("questionnaire.bmi").optional({ checkFalsy: true }).isFloat(),
  body("questionnaire.dailyWaterIntake").optional({ checkFalsy: true }).isFloat(),
  handleValidation,
];

export const validateMongoIdParam = (paramName = "id") => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
  handleValidation,
];

export const validateUserQuery = [
  query("search").optional().isString().trim(),
  query("status")
    .optional()
    .isIn([
      "waiting_review",
      "plan_ready",
      "waiting_payment",
      "payment_confirmed",
    ]),
  query("goal").optional().isIn(GOALS),
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
  handleValidation,
];

export const validateSettings = [
  body("regularPackagePrice")
    .isFloat({ min: 0 })
    .withMessage("Regular package price must be at least 0"),
  body("proPackagePrice")
    .isFloat({ min: 0 })
    .withMessage("Pro package price must be at least 0"),
  handleValidation,
];

export const validateCoupon = [
  body("code")
    .notEmpty()
    .withMessage("Coupon code is required")
    .isString()
    .trim()
    .toUpperCase(),
  body("discountPercentage")
    .isFloat({ min: 0, max: 100 })
    .withMessage("Discount percentage must be between 0 and 100"),
  body("maxUsage")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Max usage must be at least 1"),
  handleValidation,
];

export const validatePlanVisibility = [
  body("isVisible").isBoolean().withMessage("isVisible must be a boolean"),
  handleValidation,
];

export const validatePaymentQuery = [
  query("status").optional().isIn(["pending", "verified", "rejected"]),
  query("page").optional().isInt({ min: 1 }),
  query("limit").optional().isInt({ min: 1, max: 100 }),
  handleValidation,
];
