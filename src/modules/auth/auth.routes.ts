import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware";
import {
    loginController,
    logoutAllUserSessionsController,
    logoutController,
    refreshTokenController,
    registerUserController
} from "./auth.controller";

const router = Router();

router.post("/login",loginController);
router.post("/register",registerUserController);
router.post("/logout",logoutController);
router.post("/logout-all",authMiddleware,logoutAllUserSessionsController);


router.post("/refresh",refreshTokenController)


export default router;