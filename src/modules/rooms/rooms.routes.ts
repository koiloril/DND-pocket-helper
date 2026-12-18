import { Router } from "express";

import {
    closeRoomController,
    createRoomController,
    deleteRoomController,
    getActiveRoomsController,
    getMyRoomsController,
    getRoomMembersController,
    joinRoomController,
    leaveRoomController,
    reopenRoomController,
    updateRoomController
} from "./rooms.controller";

import { authMiddleware } from "../../middleware/auth.middleware";


const router = Router();

router.post("/",authMiddleware,createRoomController);
router.post("/:roomId/close",authMiddleware,closeRoomController);
router.post("/:roomId/reopen",authMiddleware,reopenRoomController);
router.delete("/:roomId",authMiddleware,deleteRoomController);

router.patch("/:roomId",authMiddleware,updateRoomController)

router.post("/:roomId/leave",authMiddleware,leaveRoomController)
router.post("/:roomId/join",authMiddleware,joinRoomController);

router.get("/",authMiddleware,getActiveRoomsController);
router.get("/myRooms",authMiddleware,getMyRoomsController);

router.get("/:roomId/roomMembers",authMiddleware,getRoomMembersController)

export default router;