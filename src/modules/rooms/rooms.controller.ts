import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.middleware";

import * as roomsServices from "./rooms.services";
import { createRoomSchema, roomIdParamSchema, updateRoomSchema } from "./rooms.validation";

export async function createRoomController(
    req: AuthRequest,
    res: Response
){
    const validation = createRoomSchema.safeParse(req.body);

    if (!validation.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);

    try {
        const roomId = await roomsServices.createRoomService({
            name: validation.data.name,
            description:validation.data.description,
            maxMembers: validation.data.maxMembers,
            createdBy: userId
        });

        res.status(201).json({
            message: "Room created successfully",
            roomId
        });

    } catch (error) {
        console.error("Failed to create room:", error);
        if (
            error instanceof Error &&
            error.message === "USER_ALREADY_IN_ROOM"
        ) {
            return res.status(409).json({
                message: "User already in room"
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function joinRoomController(
    req:AuthRequest,
    res:Response
){
    const validation = roomIdParamSchema.safeParse(req.params);

    if (!validation.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);
    const roomId = validation.data.roomId;

    try{
        await roomsServices.joinRoomService(
            {
                roomId,
                userId
            }
        )

        return res.status(200).json({
            message:"Successful entry into the room"
        })
    }catch(error){
        console.error("Failed to join room:", error);
        if(error instanceof Error){
            if(error.message === "USER_ALREADY_IN_ROOM"){
                return res.status(409).json({
                    code: error.message,
                    message: "User already in room"
                });
            }

            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "ROOM_CLOSED"){
                return res.status(409).json({
                    message:"Room closed"
                })
            }

            if(error.message === "ROOM_FULL"){
                return res.status(409).json({
                    message:"Room is full"
                })
            }

        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function leaveRoomController(
    req:AuthRequest,
    res:Response
) {
    const validation = roomIdParamSchema.safeParse(req.params);

    if (!validation.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);

    try{
        await roomsServices.leaveRoomService(
            {
                roomId:validation.data.roomId,
                userId
            }
        )

        return res.status(200).json({
            message: "Left room successfully"
        })
    }catch(error){
        console.error("Failed to leave room:", error);
        if(error instanceof Error){
            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "ROOM_CLOSED"){
                return res.status(409).json({
                    message:"Room is closed"
                })
            }

            if(error.message === "USER_NOT_IN_ROOM"){
                return res.status(409).json({
                    message:"User not in room"
                })
            }
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function closeRoomController(
    req:AuthRequest,
    res:Response
){
    const validation = roomIdParamSchema.safeParse(req.params);

    if (!validation.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);
    const roomId = validation.data.roomId;

    try{
        await roomsServices.closeRoomService(
            {
                roomId,
                userId
            }
        )

        return res.status(200).json({
            message:"Room closed successfully"
        })
    }catch(error){
        console.error("Failed to close room:", error);
        if(error instanceof Error){
            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "ROOM_CLOSED"){
                return res.status(409).json({
                    message:"Room is already closed"
                })
            }

            if(error.message === "NOT_ROOM_HOST"){
                return res.status(403).json({
                    message:"Only the room host can close the room"
                })
            }

        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function reopenRoomController(
    req:AuthRequest,
    res:Response
){
    const validation = roomIdParamSchema.safeParse(req.params);

    if (!validation.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);
    const roomId = validation.data.roomId;

    try{
        await roomsServices.reopenRoomService(
            {
                roomId,
                userId
            }
        )

        return res.status(200).json({
            message:"Room reopened successfully"
        })
    }catch(error){
        console.error("Failed to reopen room:", error);
        if(error instanceof Error){
            if(error.message === "USER_ALREADY_IN_ROOM"){
                return res.status(409).json({
                    message: "User already in room"
                });
            }

            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "NOT_ROOM_HOST"){
                return res.status(403).json({
                    message:"Only the room host can reopen the room"
                })
            }

            if(error.message === "ROOM_ALREADY_OPEN"){
                return res.status(409).json({
                    message:"Room already open"
                })
            }

        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function deleteRoomController(
    req:AuthRequest,
    res:Response
){
    const validation = roomIdParamSchema.safeParse(req.params);

    if (!validation.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);
    const roomId = validation.data.roomId;

    try{
        await roomsServices.deleteRoomService(
            {
                roomId,
                userId
            }
        )

        return res.status(200).json({
            message:"Room deleted successfully"
        })
    }catch(error){
        console.error("Failed to delete room:", error);
        if(error instanceof Error){
            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "NOT_ROOM_HOST"){
                return res.status(403).json({
                    message:"Only the room host can delete the room"
                })
            }

        }

        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function getMyRoomsController(
    req:AuthRequest,
    res:Response
){
    const userId = Number(req.userId);

    try{
        const rooms = await roomsServices.getMyRoomsService(userId);

        return res.status(200).json({
            rooms
        })
    }catch(error){
        console.error("Failed to get my rooms:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function getActiveRoomsController(
    req:AuthRequest,
    res:Response
){
    try{
        const rooms = await roomsServices.getActiveRoomsService();

        return res.status(200).json({
            rooms
        })
    }catch(error){
        console.error("Failed to get rooms:", error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
}

export async function updateRoomController(
    req:AuthRequest,
    res:Response
) {
    const validationParams = roomIdParamSchema.safeParse(req.params);

    if (!validationParams.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validationParams.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const validationBody = updateRoomSchema.safeParse(req.body);

    if (!validationBody.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validationBody.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);

    try{
        await roomsServices.updateRoomService(
            {
                roomId:validationParams.data.roomId,
                userId:userId,
                name:validationBody.data.name,
                description:validationBody.data.description,
                maxMembers:validationBody.data.maxMembers
            }
        )

        return res.status(200).json({
            message:"Update room data successfully"
        })

    }catch(error){
        console.error("Failed to update room:", error);
        if(error instanceof Error){
            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "ROOM_CLOSED"){
                return res.status(409).json({
                    message:"Room is closed"
                })
            }

            if(error.message === "NOT_ROOM_HOST"){
                return res.status(403).json({
                    message:"Only the room host can changed the room data"
                })
            }

            if(error.message === "ROOM_CAPACITY_TOO_SMALL"){
                return res.status(409).json({
                    message:"New capacity cannot be less than the current number of members"
                })
            }
        }

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}

export async function getRoomMembersController(
    req:AuthRequest,
    res:Response
) {
    const validationParams = roomIdParamSchema.safeParse(req.params);

    if (!validationParams.success) {
        return res.status(400).json({
            message: "Invalid data",
            errors: validationParams.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    const userId = Number(req.userId);
    const roomId = validationParams.data.roomId;

    try{
        const roomMembers = await roomsServices.getRoomMembersService(
            {
                userId,
                roomId
            }
        )

        return res.status(200).json({
            roomMembers
        });
    }catch(error){
        if(error instanceof Error){
            if(error.message === "ROOM_NOT_FOUND"){
                return res.status(404).json({
                    message:"Room not found"
                })
            }

            if(error.message === "ROOM_CLOSED"){
                return res.status(409).json({
                    message:"Room is closed"
                })
            }

            if(error.message === "USER_NOT_IN_ROOM"){
                return res.status(403).json({
                    message:"User is not a member of this room"
                })
            }
        }

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}
