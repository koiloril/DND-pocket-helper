import type { Response } from "express";
import type { AuthRequest } from "../../middleware/auth.middleware";

import * as roomsServices from "./rooms.services";
import { createRoomSchema, roomIdBodySchema } from "./rooms.validation";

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
            maxMembers: validation.data.maxMembers,
            createdBy: userId
        });

        res.status(201).json({
            message: "Room created successfully",
            roomId
        });

    } catch (error) {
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
    const validation = roomIdBodySchema.safeParse(req.body);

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

export async function closeRoomController(
    req:AuthRequest,
    res:Response
){
    const validation = roomIdBodySchema.safeParse(req.body);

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
            message:"Successful entry into the room"
        })
    }catch(error){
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