import mongoose from "mongoose";
import type { PaymentStatus } from "../types/express.js";

export interface IPayment extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  receiptImage: string;
  publicId?: string;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  couponCode?: string;
  planType: "regular" | "pro";
  status: PaymentStatus;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiptImage: {
      type: String,
      required: true,
    },
    publicId: { type: String },
    amount: {
      type: Number,
      required: true,
    },
    originalAmount: {
      type: Number,
      required: true,
    },
    discountAmount: {
      type: Number,
      default: 0,
    },
    couponCode: {
      type: String,
      trim: true,
    },
    planType: {
      type: String,
      enum: ["regular", "pro"],
      default: "pro",
    },
    status: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: { type: Date },
    rejectionReason: {
      type: String,
      maxlength: 500,
      trim: true,
    },
  },
  { timestamps: true },
);

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1 });

export default mongoose.model<IPayment>("Payment", paymentSchema);
