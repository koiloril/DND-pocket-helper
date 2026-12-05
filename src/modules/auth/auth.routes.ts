import { Router } from "express";

import { authMiddleware } from "../../middleware/auth.middleware";
import {
    getMyProfileController,
    loginController,
    registerUserController
} from "./auth.controller";

const router = Router();

router.post("/login",loginController);
router.post("/register",registerUserController);

router.get("/me",authMiddleware,getMyProfileController);


export default router;