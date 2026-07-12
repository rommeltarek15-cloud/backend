import mongoose from "mongoose";

export interface IDietPlan extends mongoose.Document {
  userId: mongoose.Types.ObjectId;
  pdfUrl: string;
  publicId?: string;
  fileName?: string;
  isVisible: boolean;
  uploadedBy?: mongoose.Types.ObjectId;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const dietPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    pdfUrl: {
      type: String,
      required: true,
    },
    publicId: { type: String },
    fileName: { type: String },
    isVisible: {
      type: Boolean,
      default: false,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

dietPlanSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IDietPlan>("DietPlan", dietPlanSchema);
