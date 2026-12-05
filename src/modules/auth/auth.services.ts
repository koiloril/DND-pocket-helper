import argon2 from "argon2";

import * as refreshRepository from "../refresh/refresh-tokens.repository";
import * as sessionRepository from "../sessions/sessions.repository";
import * as usersRepository from "../users/users.repository";

import { generateAccessToken } from "./auth.token";

import { createSessionCredentials } from "./auth.sessions";

import { handleDuplicateEntry } from "./auth.errors";

import { pool } from "../../database/pool";
import type {
    LoginInput,
    RegisterInput
} from "./auth.validation";



interface UserData {
    id:number;
    username:string;
    email:string;
}
interface AuthResult{
    user:UserData;
    accessToken:string,
    refreshToken:string;
}


export async function loginService(data:LoginInput):Promise<AuthResult>{
    const email = data.email.trim().toLowerCase();

    const user = await usersRepository.getUserByEmailWithPassword(email);
    if(!user){
        throw new Error("INVALID_CREDENTIALS");
    }

    const isPasswordValid = await argon2.verify(
        user.password_hash,
        data.password
    );
    if(!isPasswordValid){
        throw new Error("INVALID_CREDENTIALS");
    };


    const userId = user.id;
    const username = user.username;


    const {sessionId,expiresAt,refreshToken,refreshTokenHash} = createSessionCredentials();

    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

            await sessionRepository.createSession(
            connection,
            {
                id:sessionId,
                userId,
                expiresAt
            }
        )

        await refreshRepository.createRefreshToken(
            connection,
            {
                sessionId,
                tokenHash:refreshTokenHash,
            }
        )

        await connection.commit();
    }catch(error){
        await connection.rollback();
        handleDuplicateEntry(error);
    }finally{
        connection.release();
    }

    const accessToken = generateAccessToken({userId:userId,sessionId});

    return({
        user:{
            id:userId,
            username,
            email
        },
        accessToken,
        refreshToken 
    });
}

export async function registerUserService(data: RegisterInput):Promise<AuthResult>{
    const email = data.email.trim().toLowerCase();
    const existingEmail = await usersRepository.getUserByEmail(email);
    if(existingEmail){
        throw new Error("EMAIL_ALREADY_EXISTS")
    }

    const username = data.username.trim();
    const existingUsername = await usersRepository.getUserByUsername(username);

    if(existingUsername){
        throw new Error("USERNAME_ALREADY_EXISTS")
    }

    const passwordHash = await argon2.hash(data.password,{
        type:argon2.argon2id
    })


    const {sessionId,expiresAt,refreshToken,refreshTokenHash} = createSessionCredentials();


    let userId:number;


    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        userId = await usersRepository.createUser(
            connection,
            {
                username,
                email,
                passwordHash
            })

            await sessionRepository.createSession(
            connection,
            {
                id:sessionId,
                userId,
                expiresAt
            }
        )

        await refreshRepository.createRefreshToken(
            connection,
            {
                sessionId,
                tokenHash:refreshTokenHash,
            }
        )

        await connection.commit();
    }catch(error){
        await connection.rollback();
        throw error;
    }finally{
        connection.release();
    }

    const accessToken = generateAccessToken({userId:userId,sessionId});

    return({
        user:{
            id:userId,
            username,
            email
        },
        accessToken,
        refreshToken 
    });
}
