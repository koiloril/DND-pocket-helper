import z from "zod";

export const loginSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Ivalid email address"),
    password: z
        .string()
        .min(1,"Password is required")
})

export const registerSchema = z.object({
    username: z
        .string()
        .trim()
        .min(3, "Username must contain at least 3 characters")
        .max(50, "Username must contain at least 50 characters"),
    
    email: z
        .string()
        .trim()
        .email("Invalid email address")
        .max(255, "Email is to long"),

    password: z
        .string()
        .min(8,"Password must contain at least 8 characters")
        .max(128, "Password is to long")
});

export type loginInput = z.infer<typeof loginSchema>;

export type RegiesterInput = z.infer< typeof registerSchema>;