import mongoose, { Schema, Document } from "mongoose";

export interface IProfileUpdateRequest extends Document {
  userId: mongoose.Types.ObjectId;
  newData: {
    age?: number;
    weight?: number;
    height?: number;
    goal?: string;
    activityLevel?: string;
    mealsPerDay?: number;
    canHandleMealsPerDay?: number;
    phone?: string;
    notes?: string;
    pregnancyOrBreastfeeding?: string;
    previousSurgeries?: { has: boolean; details: string };
    selectedFoodIds?: string[];
  };
  status: "pending" | "approved" | "rejected";
  adminComment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProfileUpdateRequestSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    newData: { type: Object, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    adminComment: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IProfileUpdateRequest>(
  "ProfileUpdateRequest",
  ProfileUpdateRequestSchema
);
