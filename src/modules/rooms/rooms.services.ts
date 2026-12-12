import { pool } from "../../database/pool";
import { handleRoomDuplicateEntry } from "./rooms.error";

import type { Room } from "./rooms.repository";
import * as roomsRepository from "./rooms.repository";


interface CreateRoomServiceData{
    name:string,
    maxMembers:number,
    createdBy:number
}

interface RoomUserActionData{
    roomId:number,
    userId:number;
}


export async function createRoomService(
    data: CreateRoomServiceData
): Promise<number>{
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        const ExistingMembership = await  roomsRepository.getRoomMemberByUserId(
            connection,
            data.createdBy
        );

        if(ExistingMembership){
            throw new Error("USER_ALREADY_IN_ROOM")
        }

        const roomId = await roomsRepository.createRoom(
            connection,
            {
                name:data.name,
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
        await connection.rollback();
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

        const existingMembership = await  roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if(existingMembership){
            throw new Error("USER_ALREADY_IN_ROOM")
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
        await connection.rollback();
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
        }

        await connection.commit();
    }catch(error){
        await connection.rollback();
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

        await connection.commit();
    }catch(error){
        await connection.rollback();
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

        await connection.commit();
    }catch(error){
        await connection.rollback();
        throw error
    }finally{
        connection.release();
    }
}

export async function getMyRoomsService(
    userId:number
):Promise<Room[]>{
    return await roomsRepository.getRoomsByCreator(userId);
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
        await connection.rollback();
        handleRoomDuplicateEntry(error);
    }finally{
        connection.release();
    }
}

export async function getActiveRoomsService():Promise<Room[]>{
    return roomsRepository.getActiveRooms();
}
