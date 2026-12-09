import { Router } from "express";

import * as userController from "./users.controller";

import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.get("/",authMiddleware,userController.getAllUsers);

router.get("/me",authMiddleware,userController.getMyProfileController);

router.get("/:id",userController.getUserById);

export default router;