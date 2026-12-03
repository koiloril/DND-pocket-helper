import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getMyProfileConroller, loginController } from "./auth.controller";

const router = Router();

router.post("/login",loginController);
router.get("/me",authMiddleware,getMyProfileConroller);

export default router;