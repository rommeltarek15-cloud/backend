import mongoose from "mongoose";

export interface ISettings extends mongoose.Document {
  regularPackagePrice: number;
  proPackagePrice: number;
  currency: string;
}

const settingsSchema = new mongoose.Schema(
  {
    regularPackagePrice: {
      type: Number,
      required: true,
      default: 500,
    },
    proPackagePrice: {
      type: Number,
      required: true,
      default: 1000,
    },
    currency: {
      type: String,
      default: "EGP",
    },
  },
  { timestamps: true },
);

export default mongoose.model<ISettings>("Settings", settingsSchema);
