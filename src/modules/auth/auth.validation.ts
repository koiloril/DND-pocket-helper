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
        .max(50, "Username must contain at most 50 characters"),
    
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

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token is required")
});

export const logoutSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token is required")
})


export type LoginInput = z.infer<typeof loginSchema>;

export type RegisterInput = z.infer< typeof registerSchema>;

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>

export type LogoutInput = z.infer<typeof logoutSchema>
