import { z } from "zod";

export const createRoomSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Name must contain at least 3 characters")
        .max(100, "Name must contain at most 100 characters"),

    description: z
        .string()
        .trim()
        .max(1000,"Desctiption must contain at most 1000 characters")
        .transform((value) => value || null)
        .nullable()
        .optional(),

    maxMembers: z
        .number()
        .int("Maximum members must be an integer")
        .positive("Maximum members must be greater than zero")
        .max(15, "Maximum members must not exceed 15")
});

export const updateRoomSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Name must contain at least 3 characters")
        .max(100, "Name must contain at most 100 characters")
        .optional(),

    description: z
        .string()
        .trim()
        .max(1000,"Desctiption must contain at most 1000 characters")
        .transform((value) => value || null)
        .nullable()
        .optional(),

    maxMembers: z
        .number()
        .int("Maximum members must be an integer")
        .positive("Maximum members must be greater than zero")
        .max(15, "Maximum members must not exceed 15")
        .optional(),
}).refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
        message: "At least one field must be provided"
    }
)

export const roomIdParamSchema = z.object({
    roomId: z
        .coerce
        .number()
        .int()
        .positive()
        .max(4_294_967_295,"Room ID is too large")
});