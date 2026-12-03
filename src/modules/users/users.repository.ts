import type { ResultSetHeader } from "mysql2";
import { RowDataPacket } from "mysql2";
import { pool } from "../../database/pool";

interface User extends RowDataPacket{
    id:number;
    username:string;
    email:string;
}

interface UserWithPassword extends User{
    password_hash:string;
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

export async function getUserByEmailWithPassword(email:string): Promise<UserWithPassword | null> {
    const [rows] = await pool.execute<UserWithPassword[]>(
        `SELECT id, username, email, password_hash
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

