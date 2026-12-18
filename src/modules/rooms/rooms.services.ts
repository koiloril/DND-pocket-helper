import { pool } from "../../database/pool";
import { handleRoomDuplicateEntry } from "./rooms.error";

import type { Room, RoomMember } from "./rooms.repository";
import * as roomsRepository from "./rooms.repository";

import { removeAllRoomSockets, removeUserFromRoomSockets } from "../../socket/socket.manager";


interface CreateRoomServiceData{
    name:string,
    description?:string | null,
    maxMembers:number,
    createdBy:number
}

interface UpdateRoomServiceData{
    roomId:number,
    userId:number,
    name?:string,
    description?:string | null,
    maxMembers?:number,
}

export interface RoomUserActionData{
    roomId:number,
    userId:number
}


export async function createRoomService(
    data: CreateRoomServiceData
): Promise<number>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const existingMembership = await  roomsRepository.getRoomMemberByUserId(
            connection,
            data.createdBy
        );

        if(existingMembership){
            throw new Error("USER_ALREADY_IN_ROOM")
        }

        const roomId = await roomsRepository.createRoom(
            connection,
            {
                name:data.name,
                description:data.description ?? null,
                maxMembers:data.maxMembers,
                createdBy:data.createdBy
            }
        )

        await roomsRepository.addRoomMember(
            connection,
            {
                roomId:roomId,
                userId:data.createdBy,
                role:"HOST"
            }
        )

        await connection.commit();

        return roomId
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        handleRoomDuplicateEntry(error);
    }finally{
        connection.release();
    }
}

export async function joinRoomService(
    data:RoomUserActionData
):Promise<void>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if(!room){
            throw new Error("ROOM_NOT_FOUND")
        }

        if(room.status !== "OPEN"){
            throw new Error("ROOM_CLOSED")
        }

        const existingMembership = await roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if (existingMembership) {
            if (existingMembership.room_id !== data.roomId) {
                throw new Error("USER_ALREADY_IN_ROOM");
            }

            // Rejoining keeps the original role and does not require a free seat.
            await connection.commit();
            return;
        }

        const memberCount = await roomsRepository.countRoomMembers(
            connection,
            data.roomId
        )

        if(memberCount >= room.max_members){
            throw new Error("ROOM_FULL")
        }

        await roomsRepository.addRoomMember(
            connection,
            {
                roomId:data.roomId,
                userId:data.userId,
                role:"PLAYER"
            }
        )

        await connection.commit();
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        handleRoomDuplicateEntry(error);
    }finally{
        connection.release();
    }
}

export async function leaveRoomService(
    data:RoomUserActionData
):Promise<void>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if(!room){
            throw new Error("ROOM_NOT_FOUND")
        }

        if(room.status !== "OPEN"){
            throw new Error("ROOM_CLOSED")
        }

        const existingMembership = await  roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if(
            !existingMembership ||
            existingMembership.room_id !== data.roomId
        ){
            throw new Error("USER_NOT_IN_ROOM")
        }

        if(existingMembership.role === "PLAYER"){
            await roomsRepository.removeRoomMember(
                connection,
                {
                    roomId:existingMembership.room_id,
                    userId:existingMembership.user_id
                }
            )

            removeUserFromRoomSockets(
                data.userId,
                data.roomId
            )
        }
        else if(existingMembership.role === "HOST"){
            await roomsRepository.updateRoomStatus(
                connection,
                data.roomId,
                "CLOSED"
            )

            await roomsRepository.removeRoomMembers(
                connection,
                data.roomId
            );

            removeAllRoomSockets(
                data.roomId
            )
        }

        await connection.commit();
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        throw error;
    }finally{
        connection.release();
    }
}

export async function closeRoomService(
    data:RoomUserActionData
):Promise<void>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if(!room){
            throw new Error("ROOM_NOT_FOUND");
        }

        if(room.status !== "OPEN"){
            throw new Error("ROOM_CLOSED");
        }

        const existingMembership = await  roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if(
            !existingMembership ||
            existingMembership.room_id !== data.roomId ||
            existingMembership.role !== "HOST"
        ){
            throw new Error("NOT_ROOM_HOST")
        }

        await roomsRepository.updateRoomStatus(
            connection,
            data.roomId,
            "CLOSED"
        )

        await roomsRepository.removeRoomMembers(
            connection,
            data.roomId
        );

        removeAllRoomSockets(
            data.roomId
        )

        await connection.commit();
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        throw error;
    }finally{
        connection.release();
    }
}

export async function deleteRoomService(
    data:RoomUserActionData
):Promise<void>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if(!room){
            throw new Error("ROOM_NOT_FOUND")
        }

        if(room.created_by !== data.userId){
            throw new Error("NOT_ROOM_HOST")
        }
        
        await roomsRepository.deleteRoom(
            connection,
            data.roomId
        );

        removeAllRoomSockets(
            data.roomId
        )

        await connection.commit();
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        throw error
    }finally{
        connection.release();
    }
}

export async function getMyRoomsService(
    userId:number
):Promise<Room[]>{
    return roomsRepository.getRoomsByCreator(userId);
}

export async function reopenRoomService(
    data:RoomUserActionData
):Promise<void>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if(!room){
            throw new Error("ROOM_NOT_FOUND")
        }

        if(room.created_by !== data.userId){
            throw new Error("NOT_ROOM_HOST")
        }

        if(room.status !== "CLOSED"){
            throw new Error("ROOM_ALREADY_OPEN")
        }

        const existingMembership = await roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if (existingMembership) {
            throw new Error("USER_ALREADY_IN_ROOM");
        }
        

        await roomsRepository.updateRoomStatus(
            connection,
            data.roomId,
            "OPEN"
        );

        await roomsRepository.addRoomMember(
            connection,
            {
                roomId:data.roomId,
                userId:data.userId,
                role:"HOST"
            }
        )

        await connection.commit();
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        handleRoomDuplicateEntry(error);
    }finally{
        connection.release();
    }
}

export async function getActiveRoomsService():Promise<Room[]>{
    return roomsRepository.getActiveRooms();
}

export async function updateRoomService(
    data: UpdateRoomServiceData
): Promise<void>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if(!room){
            throw new Error("ROOM_NOT_FOUND");
        }

        if(room.status !== "OPEN"){
            throw new Error("ROOM_CLOSED")
        }

        if(room.created_by !== data.userId){
            throw new Error("NOT_ROOM_HOST")
        }

        const existingMembership = await  roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if(
            !existingMembership ||
            existingMembership.room_id !== data.roomId ||
            existingMembership.role !== "HOST"
        ){
            throw new Error("NOT_ROOM_HOST")
        }

        const roomMembers = await roomsRepository.countRoomMembers(
            connection,
            data.roomId
        );

        if(
            data.maxMembers !== undefined &&
            data.maxMembers < roomMembers
        ){
            throw new Error("ROOM_CAPACITY_TOO_SMALL")
        }

        await roomsRepository.updateRoom(
            connection,
            data.roomId,
            {
                name:data.name,
                description:data.description,
                maxMembers:data.maxMembers
            }
        )

        await connection.commit();
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        throw error;
    }finally{
        connection.release();
    }
}

export async function validateRoomSocketJoinService(
    roomId: number,
    userId: number,
    joinSocket: () => Promise<void>,
    leaveSocket: () => Promise<void>
): Promise<void> {
    const connection = await pool.getConnection();
    let joinAttempted = false;

    try {
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            roomId
        );

        if (!room) {
            throw new Error("ROOM_NOT_FOUND");
        }

        if (room.status !== "OPEN") {
            throw new Error("ROOM_CLOSED");
        }

        const membership =
            await roomsRepository.getRoomMemberByUserId(
                connection,
                userId
            );

        if (!membership || membership.room_id !== roomId) {
            throw new Error("USER_NOT_IN_ROOM");
        }

        joinAttempted = true;

        await joinSocket();

        await connection.commit();
    } catch (error) {
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }

        if (joinAttempted) {
            try {
                await leaveSocket();
            } catch (cleanupError) {
                console.error("Socket cleanup failed:", cleanupError);
            }
        }

        throw error;
    } finally {
        connection.release();
    }
}

export async function getRoomMembersService(
    data:RoomUserActionData
):Promise<RoomMember[]>{
    const connection = await pool.getConnection();
    try{
        await connection.beginTransaction();

        const room = await roomsRepository.getRoomById(
                connection,
                data.roomId
            );
    
            if(!room){
                throw new Error("ROOM_NOT_FOUND")
            }
    
            if(room.status !== "OPEN"){
                throw new Error("ROOM_CLOSED") 
            }

            const thisRoomMembership = await roomsRepository.getRoomMemberByUserId(
                connection,
                data.userId
            )

            if(!thisRoomMembership ||
                thisRoomMembership.room_id !== data.roomId
            ){
                throw new Error("USER_NOT_IN_ROOM")
            }

            const roomMembers = await roomsRepository.getRoomMembers(
                connection,
                data.roomId
            );

            await connection.commit();
            return roomMembers;
    }catch(error){
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Transaction rollback failed:", rollbackError);
        }
        throw error;
    }finally{
        connection.release();
    }
}
