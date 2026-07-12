export type PlanType = "regular" | "pro";

export const resolveUserPlanType = (
  accountStatus: string | undefined,
  planType: PlanType | null | undefined,
): PlanType | null => {
  if (accountStatus !== "payment_confirmed") return null;
  if (planType === "regular" || planType === "pro") return planType;
  return null;
};
