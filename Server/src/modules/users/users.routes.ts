import { Router } from "express";

import * as userController from "./users.controller";

const router = Router();

router.get("/",userController.getAllUsers);

router.get("/:id",userController.getUserById);

router.post("/regiester",userController.registerUser);

export default router;