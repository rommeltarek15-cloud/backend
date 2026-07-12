import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import type {
  AccountStatus,
  AuthProvider,
  GoalType,
  PreferredLanguage,
  UserRole,
  ActivityLevel,
  Gender,
} from "../types/express.js";

export interface IQuestionnaire {
  age?: number;
  weight?: number;
  height?: number;
  gender?: Gender;
  pregnancyOrBreastfeeding?: string;
  mealsPerDay?: number;
  canHandleMealsPerDay?: 3 | 4;
  previousSurgeries?: { has: boolean; details: string };
  chronicDiseases?: { has: boolean; details: string };
  healthIssuesOrMedications?: { has: boolean; details: string };
  supplements?: { has: boolean; details: string };
  canTakeSupplements?: boolean;
  bmi?: number;
  dailyWaterIntake?: number;
  activityLevel?: ActivityLevel;
  goal?: GoalType;
  notes?: string;
  phone?: string;
  inBodyImage?: string;
  inBodyPublicId?: string;
  selectedFoods?: mongoose.Types.ObjectId[];
  isCompleted: boolean;
  isEditable: boolean;
  submittedAt?: Date;
}

export interface IUser extends mongoose.Document {
  name: string;
  email: string;
  password?: string;
  profileImage?: string;
  role: UserRole;
  preferredLanguage: PreferredLanguage;
  authProvider: AuthProvider;
  oauthId?: string;
  isActive: boolean;
  lastLogin?: Date;
  accountStatus: AccountStatus;
  planType?: "regular" | "pro" | null;
  questionnaire: IQuestionnaire;
  hasSeenTutorial: boolean;
  passwordResetOtp?: string;
  passwordResetExpires?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const questionnaireSchema = new mongoose.Schema(
  {
    age: { type: Number, min: 1, max: 120 },
    weight: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    gender: { type: String, enum: ["male", "female"] },
    pregnancyOrBreastfeeding: { type: String, trim: true },
    mealsPerDay: { type: Number, min: 1, max: 10 },
    canHandleMealsPerDay: { type: Number, enum: [3, 4] },
    previousSurgeries: {
      has: { type: Boolean, default: false },
      details: { type: String, trim: true },
    },
    chronicDiseases: {
      has: { type: Boolean, default: false },
      details: { type: String, trim: true },
    },
    healthIssuesOrMedications: {
      has: { type: Boolean, default: false },
      details: { type: String, trim: true },
    },
    supplements: {
      has: { type: Boolean, default: false },
      details: { type: String, trim: true },
    },
    canTakeSupplements: { type: Boolean },
    bmi: { type: Number },
    dailyWaterIntake: { type: Number },
    activityLevel: {
      type: String,
      enum: ["sedentary", "light", "moderate", "active", "very_active"],
    },
    goal: {
      type: String,
      enum: [
        "gain_muscle",
        "lose_weight",
        "maintain_weight",
        "pregnancy_nutrition",
        "children_nutrition",
        "sports_nutrition",
        "therapeutic_nutrition",
        "plant_based_diets",
      ],
    },
    notes: { type: String, maxlength: 2000, trim: true },
    phone: { type: String, trim: true },
    inBodyImage: { type: String },
    inBodyPublicId: { type: String },
    selectedFoods: [{ type: mongoose.Schema.Types.ObjectId, ref: "Food" }],
    isCompleted: { type: Boolean, default: false },
    isEditable: { type: Boolean, default: true },
    submittedAt: { type: Date },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    profileImage: {
      type: String,
      default:
        "https://res.cloudinary.com/demo/image/upload/w_200,h_200,c_thumb,g_face/sample.jpg",
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    preferredLanguage: {
      type: String,
      enum: ["en", "ar"],
      default: "ar",
    },
    authProvider: {
      type: String,
      enum: ["local", "google", "facebook"],
      default: "local",
    },
    oauthId: {
      type: String,
      sparse: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    accountStatus: {
      type: String,
      enum: [
        "waiting_review",
        "plan_ready",
        "waiting_payment",
        "payment_confirmed",
      ],
      default: "waiting_review",
    },
    planType: {
      type: String,
      enum: ["regular", "pro", null],
      default: null,
    },
    questionnaire: {
      type: questionnaireSchema,
      default: () => ({ isEditable: true }),
    },
    hasSeenTutorial: {
      type: Boolean,
      default: false,
    },
    passwordResetOtp: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true },
);

userSchema.index({ authProvider: 1, oauthId: 1 }, { unique: true, sparse: true });

userSchema.pre("save", async function (next) {
  if (!this.isModified("password") || !this.password) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export default mongoose.model<IUser>("User", userSchema);
