import { z } from "zod";

export const createRoomSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Name must contain at least 3 characters")
        .max(100, "Name must contain at most 100 characters"),

    maxMembers: z
        .number()
        .int("Maximum members must be an integer")
        .positive("Maximum members must be greater than zero")
});

export const roomIdBodySchema = z.object({
    roomId: z
        .number()
        .int()
        .positive()
});

export const roomIdParamSchema = z.object({
    roomId: z
        .coerce
        .number()
        .int()
        .positive()
});