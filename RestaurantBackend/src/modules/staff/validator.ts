import z from "zod";

export const staffCreateInputSchema = z.object({
  username: z
    .string({ message: "Username is required" })
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must be at most 50 characters"),
  email: z
    .string({ message: "Email is required" })
    .email("Invalid email address"),
  password: z
    .string({ message: "Password is required" })
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must be at most 100 characters"),
});

export type T_StaffCreateInput = z.infer<typeof staffCreateInputSchema>;

export const validateStaffCreate = (data: unknown) =>
  staffCreateInputSchema.parse(data);
