import type { ResultSetHeader } from "mysql2";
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


export async function createUser(
    username:string,
    email:string,
    passwordHash:string
) : Promise<number> {
    const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO users 
        (username, email, password_hash)
        VALUES (?, ?, ?);`,
        [username,email,passwordHash]
    );

    return result.insertId;
}
