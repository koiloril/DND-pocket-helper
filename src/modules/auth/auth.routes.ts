import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { getMyProfileController, loginController } from "./auth.controller";

const router = Router();

router.post("/login",loginController);
router.get("/me",authMiddleware,getMyProfileController);

export default router;