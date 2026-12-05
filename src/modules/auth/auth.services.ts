import argon2 from "argon2";
import crypto from "node:crypto";
import { env } from "../../config/env";

import * as usersRepository from "../users/users.repository";
import * as sessionRepository from "../sessions/sessions.repository";
import * as refreshRepository from "../refresh/refresh-tokens.repository";

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken
} from "./auth.token";

import { 
    loginInput, 
    RegisterInput 
} from "./auth.validation";
import { pool } from "../../database/pool";

interface userData{
    userId:number;
    accessToken:string,
    refreshToken:string;
}

export async function loginService(data:loginInput){
    const email = data.email.toLowerCase();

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
    }
    const accessToken : string = "token";

    return{
        accessToken,
        id:user.id,
        username:user.username,
        email:user.email
    }
}

export async function registerUserService(data: RegisterInput):Promise<userData>{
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


    const sessionId = crypto.randomUUID();

    const expiresAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
    )


    const refreshToken = generateRefreshToken();

    const refreshTokenHash = hashRefreshToken(refreshToken);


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
                id:sessionId,
                tokenHash:refreshTokenHash,
            }
        )

        await connection.commit();
    }catch(error){
        await connection.rollback();
        throw new Error("Registration failed");
    }finally{
       await connection.release();
    }

    const accessToken = generateAccessToken({userId:userId,sessionId});

    return({
        userId,
        accessToken,
        refreshToken 
    });
}
