import { RowDataPacket } from "mysql2";

import { pool } from "../../database/pool";

interface UserWithPassword extends RowDataPacket{
    id:number;
    username:string;
    email:string;
    password_hash:string;
}


export async function getUserByEmailWithPassword(email:string): Promise<UserWithPassword | null> {
    const [rows] = await pool.execute<UserWithPassword[]>(
        `SELECT id, username, email, password_hash
        FROM users
        WHERE email = ?`,
        [email]
    );

    return rows[0] ?? null;
}