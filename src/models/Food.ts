import mongoose from "mongoose";
import type { FoodCategory } from "../types/express.js";

export interface IFood extends mongoose.Document {
  nameAr: string;
  nameEn: string;
  category: FoodCategory;
  image: string;
  publicId?: string;
  price: number;
  descriptionAr?: string;
  descriptionEn?: string;
  isAvailable: boolean;
  useForGoals?: string[];
}

const foodSchema = new mongoose.Schema(
  {
    nameAr: {
      type: String,
      required: [true, "Food name in Arabic is required"],
      trim: true,
    },
    nameEn: {
      type: String,
      required: [true, "Food name in English is required"],
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "animal_protein",
        "plant_protein",
        "simple_carbs",
        "complex_carbs",
        "fiber",
        "healthy_fats",
        "healthy_snacks",
      ],
      required: [true, "Category is required"],
    },
    image: {
      type: String,
      required: [true, "Image URL is required"],
    },
    publicId: {
      type: String,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0,
    },
    descriptionAr: {
      type: String,
      trim: true,
    },
    descriptionEn: {
      type: String,
      trim: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    useForGoals: [{
      type: String,
      enum: [
        "lose_weight",
        "gain_muscle",
        "maintain_weight",
        "sports_nutrition",
        "therapeutic_nutrition",
        "pregnancy_nutrition",
        "plant_based_diets"
      ]
    }]
  },
  { timestamps: true },
);

export default mongoose.model<IFood>("Food", foodSchema);
