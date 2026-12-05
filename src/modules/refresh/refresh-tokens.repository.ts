import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";

interface RefreshTokenData{
    sessionId:string,
    tokenHash:string
}

interface RefreshToken extends RowDataPacket{
    id:number;
    session_id:string;
    token_hash:string;
    used_at:Date | null;
    created_at:Date;
}
 
export async function createRefreshToken(
    connection:PoolConnection,
    data:RefreshTokenData
):Promise<void>{
    await connection.execute(
        `INSERT INTO refresh_tokens (
            session_id,
            token_hash)
        VALUES (?, ?)`,
        [data.sessionId,data.tokenHash]
    )
}

export async function getRefreshTokenByHash(
    connection:PoolConnection,
    token_hash:string
):Promise<RefreshToken | null>{
    const [rows] =await connection.execute<RefreshToken[]>(
        `SELECT
            id,
            session_id,
            token_hash,
            used_at,
            created_at
        FROM refresh_tokens
        WHERE token_hash = ?`,
        [token_hash]
    )

    return rows[0] ?? null;
}

export async function markRefreshTokenAsUsed(
    connection:PoolConnection,
    token_hash:string
):Promise<boolean>{
    const [result] = await connection.execute<ResultSetHeader>(
        `UPDATE refresh_tokens
        SET used_at = CURRENT_TIMESTAMP(3)
        WHERE token_hash = ?
        AND used_at IS NULL`,
        [token_hash]
    )

    return result.affectedRows === 1;
}