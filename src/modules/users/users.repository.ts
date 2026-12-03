import { RowDataPacket } from "mysql2";
import { pool } from "../../database/pool";

interface User extends RowDataPacket{
    id:number;
    username:string;
    email:string;
}

export async function getAllUsers(): Promise<User[]>{
    const [rows] = await pool.query<User[]>(
        `SELECT id, username, email FROM users ORDER BY id`
    );

    return rows;
}

export async function getUserById(id:number): Promise<User | null> {
    const [rows] = await pool.execute<User[]>(
        `SELECT id, username, email
        FROM users
        WHERE id = ?`,
        [id]
    );

    return rows[0] ?? null;
}

export async function getUserByEmail(email:string): Promise<User | null> {
    const [rows] = await pool.execute<User[]>(
        `SELECT id, username, email
        FROM users
        WHERE email = ?`,
        [email]
    );

    return rows[0] ?? null;
}

export async function getUserByUsername(username:string): Promise<User | null> {
    const [rows] = await pool.execute<User[]>(
        `SELECT id, username, email
        FROM users
        WHERE username = ?`,
        [username]
    );

    return rows[0] ?? null;
}
