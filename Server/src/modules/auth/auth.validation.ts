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


export type loginInput = z.infer<typeof loginSchema>;