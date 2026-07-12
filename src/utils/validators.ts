import type { GoalType } from "../types/express.js";

export const GOALS: GoalType[] = [
  "gain_muscle",
  "lose_weight",
  "maintain_weight",
  "pregnancy_nutrition",
  "children_nutrition",
  "sports_nutrition",
  "therapeutic_nutrition",
  "plant_based_diets",
];

export const isValidGoal = (goal: string): goal is GoalType =>
  GOALS.includes(goal as GoalType);

export const isValidObjectId = (id: string): boolean =>
  /^[a-fA-F0-9]{24}$/.test(id);
