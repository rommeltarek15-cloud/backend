import { Types } from "mongoose";

export type UserRole = "user" | "admin";
export type PreferredLanguage = "en" | "ar";
export type AuthProvider = "local" | "google" | "facebook";
export type AccountStatus =
  | "waiting_review"
  | "plan_ready"
  | "waiting_payment"
  | "payment_confirmed";

export type GoalType =
  | "gain_muscle"
  | "lose_weight"
  | "maintain_weight"
  | "pregnancy_nutrition"
  | "children_nutrition"
  | "sports_nutrition"
  | "therapeutic_nutrition"
  | "plant_based_diets";
export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";
export type FoodCategory =
  | "animal_protein"
  | "plant_protein"
  | "simple_carbs"
  | "complex_carbs"
  | "fiber"
  | "healthy_fats"
  | "healthy_snacks";
export type Gender = "male" | "female";
export type PaymentStatus = "pending" | "verified" | "rejected";

export interface JwtPayload {
  _id: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface User {
      _id: Types.ObjectId | string;
      role: UserRole;
    }
  }
}

export {};
