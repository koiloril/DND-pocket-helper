import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware";
import { getChatHistoryController } from "./chat.controller";

const router = Router();

// GET /api/rooms/:roomId/messages?limit=50&beforeId=123
router.get("/:roomId/messages", authMiddleware, getChatHistoryController);

export default router;
