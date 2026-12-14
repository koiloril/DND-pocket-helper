import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../../database/pool";

interface User extends RowDataPacket{
    id:number;
    username:string;
    email:string;
}

interface PublicUser extends RowDataPacket{
    id:number;
    username:string;
}

interface UserWithPassword extends User{
    password_hash:string;
}

interface CreateUserData{
    username:string;
    email:string;
    passwordHash:string;
}

export async function getAllUsers(): Promise<PublicUser[]>{
    const [rows] = await pool.query<PublicUser[]>(
        `SELECT id, username FROM users ORDER BY id`
    );

    return rows;
}

export async function getPublicUserById(id:number): Promise<PublicUser | null> {
    const [rows] = await pool.execute<PublicUser[]>(
        `SELECT id, username
        FROM users
        WHERE id = ?`,
        [id]
    );

    return rows[0] ?? null;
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

export async function getUserByIdWithConnection(
    connection:PoolConnection,
    id:number
): Promise<User | null> {
    const [rows] = await connection.execute<User[]>(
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
    connection:PoolConnection,
    data: CreateUserData
):Promise<number> {
    const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO users (
            username, 
            email, 
            password_hash)
        VALUES (?, ?, ?);`,
        [data.username,data.email,data.passwordHash]
    );

    return result.insertId;
}

