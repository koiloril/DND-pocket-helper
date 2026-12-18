import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../../database/pool";


interface CreateRoomData{
    name:string,
    description:string | null,
    maxMembers:number,
    createdBy:number
}

interface UpdateRoomData{
    name?:string,
    description?:string | null,
    maxMembers?:number,
}

interface AddRoomMemberData{
    roomId:number,
    userId:number,
    role:"HOST" | "PLAYER"
}

export interface Room extends RowDataPacket{
    id:number,
    name:string,
    description:string | null,
    max_members:number,
    created_by:number,
    status: "OPEN" | "CLOSED",
    created_at:Date
}

export interface RoomMember extends RowDataPacket{
    id:number;
    username:string;
    role:"PLAYER" | "HOST";
}

interface RoomMemberships extends RowDataPacket{
    room_id:number,
    user_id:number,
    role:"HOST" | "PLAYER",
    joined_at:Date
}

interface RoomMembersCount extends RowDataPacket{
    membersCount:number;
}

interface LeaveRoomData{
    roomId:number,
    userId:number
}



export async function createRoom(
    connection:PoolConnection,
    data:CreateRoomData
):Promise<number>{
    const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO rooms (
        name,
        description,
        max_members,
        created_by)
        VALUES (?, ?, ?, ?);`,
        [data.name,data.description,data.maxMembers,data.createdBy]
    )

    return result.insertId;
}

export async function addRoomMember(
    connection:PoolConnection,
    data:AddRoomMemberData
):Promise<void>{
    await connection.execute(
        `INSERT INTO room_members (
        room_id,
        user_id,
        role)
        VALUES (?, ?, ?);`,
        [data.roomId,data.userId,data.role]
    )
}

export async function getRoomById(
    connection:PoolConnection,
    roomId:number
):Promise<Room | null>{
    const [rows] = await connection.execute<Room[]>(
        `SELECT 
            id,
            name,
            description,
            max_members,
            created_by,
            status,
            created_at
        FROM rooms
        WHERE id = ?`,
        [roomId]
    )

    return rows[0] ?? null;
}

export async function getRoomByIdForUpdate(
    connection:PoolConnection,
    roomId:number
):Promise<Room | null>{
    const [rows] = await connection.execute<Room[]>(
        `SELECT 
            id,
            name,
            description,
            max_members,
            created_by,
            status,
            created_at
        FROM rooms
        WHERE id = ?
        FOR UPDATE`,
        [roomId]
    )

    return rows[0] ?? null;
}

export async function getRoomMemberships(
    connection:PoolConnection,
    roomId:number
):Promise<RoomMemberships[]>{
    const [rows] = await connection.execute<RoomMemberships[]>(
        `SELECT 
            room_id,
            user_id,
            role,
            joined_at
        FROM room_members
        WHERE room_id = ?`,
        [roomId]
    )

    return rows;
}

export async function countRoomMembers(
    connection:PoolConnection,
    roomId:number
):Promise<number>{
    const [rows] = await connection.execute<RoomMembersCount[]>(
        `SELECT COUNT(*) as membersCount
        FROM room_members
        WHERE room_id = ?`,
        [roomId]
    )

    return rows[0].membersCount;
}

export async function getRoomMemberByUserId(
    connection:PoolConnection,
    userId:number
):Promise<RoomMemberships | null>{
    const [rows] = await connection.execute<RoomMemberships[]>(
        `SELECT 
            room_id,
            user_id,
            role,
            joined_at
        FROM room_members
        WHERE user_id = ?`,
        [userId]
    )

    return rows[0] ?? null;
}

export async function updateRoomStatus(
    connection:PoolConnection,
    roomId:number,
    status:"OPEN" | "CLOSED"
):Promise<void>{
    await connection.execute(
        `UPDATE rooms
            SET status = ?
        WHERE id = ?`,
        [status,roomId]
    )
}

export async function removeRoomMembers(
    connection:PoolConnection,
    roomId:number,
):Promise<void>{
    await connection.execute(
        `DELETE 
            FROM room_members
        WHERE room_id = ?`,
        [roomId]
    )
}

export async function removeRoomMember(
    connection:PoolConnection,
    data:LeaveRoomData,
):Promise<void>{
    await connection.execute(
        `DELETE 
            FROM room_members
        WHERE room_id = ?
            AND user_id = ?`,
        [data.roomId,data.userId]
    )
}

export async function deleteRoom(
    connection:PoolConnection,
    roomId:number
): Promise<void> {
    await connection.execute(
        `DELETE FROM rooms
        WHERE id = ?`,
        [roomId]
    )
}

export async function getRoomsByCreator(
    userId:number
): Promise<Room[]> {
    const [rows] = await pool.execute<Room[]>(
        `SELECT
            id,
            name,
            description,
            max_members,
            created_by,
            status,
            created_at
        FROM rooms
        WHERE created_by = ?
        ORDER BY created_at DESC, id DESC`,
        [userId]
    )

    return rows;
}

export async function getActiveRooms(): Promise<Room[]> {
    const [rows] = await pool.execute<Room[]>(
        `SELECT
            id,
            name,
            description,
            max_members,
            created_by,
            status,
            created_at
        FROM rooms
        WHERE status = 'OPEN'
        ORDER BY created_at DESC, id DESC`
    );

    return rows;
}

export async function updateRoom(
    connection:PoolConnection,
    roomId:number,
    data:UpdateRoomData
):Promise<void>{
    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    if(data.name !== undefined){
        updates.push("name = ?");
        values.push(data.name)
    }

    if(data.description !== undefined){
        updates.push("description = ?");
        values.push(data.description)
    }

    if(data.maxMembers !== undefined){
        updates.push("max_members = ?");
        values.push(data.maxMembers)
    }

    if(updates.length === 0){
        return;
    }

    await connection.execute(
        `UPDATE rooms
            SET ${updates.join(',')}
        WHERE id = ?`,
        [...values,roomId]
    )
}

export async function getRoomMembers(
    connection:PoolConnection,
    roomId:number
):Promise<RoomMember[]>{
    const [rows] = await connection.execute<RoomMember[]>(
        `SELECT usr.id, usr.username, rm.role
        FROM users usr
        INNER JOIN room_members rm ON usr.id = rm.user_id
        WHERE rm.room_id = ?
        ORDER BY usr.username`,
        [roomId]
    )

    return rows
}
