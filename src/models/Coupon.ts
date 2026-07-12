import mongoose from "mongoose";

export interface ICoupon extends mongoose.Document {
  code: string;
  discountPercentage: number;
  isActive: boolean;
  expiresAt?: Date;
  usageCount: number;
  maxUsage?: number;
}

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    discountPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    expiresAt: {
      type: Date,
    },
    usageCount: {
      type: Number,
      default: 0,
    },
    maxUsage: {
      type: Number,
    },
  },
  { timestamps: true },
);

export default mongoose.model<ICoupon>("Coupon", couponSchema);
