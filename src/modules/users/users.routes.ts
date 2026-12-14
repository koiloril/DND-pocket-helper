import { Router } from "express";

import {
    getAllUsersController,
    getMyProfileController,
    getUserByIdController
} from "./users.controller";

import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.get("/",authMiddleware,getAllUsersController);

router.get("/me",authMiddleware,getMyProfileController);

router.get("/:id",authMiddleware,getUserByIdController);

export default router;