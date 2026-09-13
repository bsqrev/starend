// Shared by the change-password form and its server action. Relative imports
// only: this file is compiled into the plain-node test build.
import { z } from "zod";

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Required"),
    newPassword: z
      .string()
      .min(PASSWORD_MIN, `At least ${PASSWORD_MIN} characters`)
      .max(PASSWORD_MAX, `${PASSWORD_MAX} characters max`),
    confirmPassword: z.string().min(1, "Required"),
  })
  .superRefine((value, ctx) => {
    if (value.confirmPassword && value.newPassword !== value.confirmPassword) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "Doesn't match the new password" });
    }
    if (value.newPassword && value.newPassword === value.currentPassword) {
      ctx.addIssue({ code: "custom", path: ["newPassword"], message: "Choose something different from the current password" });
    }
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
