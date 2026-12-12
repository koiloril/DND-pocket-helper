import type { RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../../database/pool";

interface CreateSessionData{
    id:string;
    userId:number,
    expiresAt:Date;
}

interface Session extends RowDataPacket{
    id:string;
    user_id:number;
    expires_at:Date;
    revoked_at:Date | null;
    created_at:Date;
}

export async function createSession(
    connection: PoolConnection,
    data:CreateSessionData
): Promise<void>{

    await connection.execute(`
         INSERT INTO auth_sessions
            (id, 
            user_id, 
            expires_at)
        VALUES (?, ?, ?)`,
    [
        data.id,
        data.userId,
        data.expiresAt
    ])
}

export async function getSessionById(
    connection: PoolConnection,
    sessionId:string
): Promise<Session | null>{
    const [rows] = await connection.execute<Session[]>(
        `SELECT
            id,
            user_id,
            expires_at,
            revoked_at,
            created_at
        FROM auth_sessions
        WHERE id = ?`,
        [sessionId]
    );
    return rows[0] ?? null
}

export async function getSessionByIdForUpdate(
    connection:PoolConnection,
    sessionId:string
):Promise<Session | null>{
    const [rows] = await connection.execute<Session[]>(
        `SELECT 
            id,
            user_id,
            expires_at,
            revoked_at,
            created_at
        FROM auth_sessions
        WHERE id = ? 
        FOR UPDATE`,
        [sessionId]
    )

    return rows[0] ?? null;
}

export async function revokeSession(
    connection:PoolConnection,
    sessionId:string
):Promise<void>{
    await connection.execute(
        `UPDATE auth_sessions
            SET revoked_at = CURRENT_TIMESTAMP(3)
        WHERE id=? AND revoked_at IS NULL`,
        [sessionId]
    )
}

export async function revokeAllUserSessions(
    connection:PoolConnection,
    userId:number
):Promise<void>{
    await connection.execute(
        `UPDATE auth_sessions
        SET revoked_at = CURRENT_TIMESTAMP(3)
        WHERE user_id = ?
            AND revoked_at IS NULL;`,
        [userId]
    )
}

export async function getActiveSessionById(
    sessionId: string
): Promise<Session | null>{
    const [session] = await pool.execute<Session[]>(
        `SELECT
            id,
            user_id,
            expires_at,
            revoked_at,
            created_at
        FROM auth_sessions
        WHERE id = ?
            AND revoked_at IS NULL
            AND expires_at > CURRENT_TIMESTAMP(3)`,
        [sessionId]
    );

    return session[0] ?? null;
}