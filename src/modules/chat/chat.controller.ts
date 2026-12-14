import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.middleware";

import {
    chatHistoryParamsSchema,
    chatHistoryQuerySchema
} from "./chat.validation";
import { getChatHistoryService } from "./chat.services";

export async function getChatHistoryController(
    req: AuthRequest,
    res: Response
) {
    const paramsValidation = chatHistoryParamsSchema.safeParse(req.params);

    if (!paramsValidation.success) {
        return res.status(400).json({
            message: "Invalid room ID",
            errors: paramsValidation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const queryValidation = chatHistoryQuerySchema.safeParse(req.query);

    if (!queryValidation.success) {
        return res.status(400).json({
            message: "Invalid query",
            errors: queryValidation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = req.userId;

    if (userId === undefined) {
        return res.status(401).json({
            message: "Unauthorized"
        });
    }

    try {
        const history = await getChatHistoryService({
            roomId: paramsValidation.data.roomId,
            userId,
            beforeId: queryValidation.data.beforeId,
            limit: queryValidation.data.limit
        });

        return res.status(200).json(history);
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "ROOM_NOT_FOUND") {
                return res.status(404).json({
                    message: "Room not found"
                });
            }

            if (error.message === "ROOM_CLOSED") {
                return res.status(409).json({
                    message: "Room is closed"
                });
            }

            if (error.message === "USER_NOT_IN_ROOM") {
                return res.status(403).json({
                    message: "You are not a member of this room"
                });
            }
        }

        console.error("Get chat history error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}
