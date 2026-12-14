import { z } from "zod";

const MAX_UNSIGNED_INT = 4_294_967_295;

export const chatSendSchema = z.object({
    roomId: z
        .number()
        .int()
        .positive()
        .max(MAX_UNSIGNED_INT, "Room ID is too large"),

    text: z
        .string()
        .trim()
        .min(1, "Message cannot be empty")
        .max(2000, "Message must not exceed 2000 characters")
});

export const chatHistoryParamsSchema = z.object({
    roomId: z.coerce
        .number()
        .int()
        .positive()
        .max(MAX_UNSIGNED_INT, "Room ID is too large")
});

export const chatHistoryQuerySchema = z.object({
    beforeId: z.coerce
        .number()
        .int()
        .positive()
        .max(MAX_UNSIGNED_INT, "Message ID is too large")
        .optional(),

    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .default(50)
});
