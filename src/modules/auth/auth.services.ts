import argon2 from "argon2";

import * as refreshRepository from "../refresh/refresh-tokens.repository";
import * as sessionRepository from "../sessions/sessions.repository";
import * as usersRepository from "../users/users.repository";

import { generateAccessToken, generateRefreshToken, hashRefreshToken } from "./auth.token";

import { createSessionCredentials } from "./auth.sessions";

import { handleDuplicateEntry } from "./auth.errors";

import { pool } from "../../database/pool";
import type { LoginInput, RegisterInput } from "./auth.validation";

import { disconnectSessionSockets, disconnectUserSockets } from "../../socket/socket.manager";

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

//Сервис логина пользователя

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
        throw error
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

//Сервис регистрации пользователей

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
        handleDuplicateEntry(error)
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

//Ротация рефреш токена

export async function refreshTokenService(
    refreshToken: string
): Promise<AuthResult> {
    let transactionFinished = false;

    const refreshTokenHash = hashRefreshToken(refreshToken);
    const connection = await pool.getConnection();

   try{
    await connection.beginTransaction();

    const oldRefreshToken = await refreshRepository.getRefreshTokenByHash(
        connection,
        refreshTokenHash
    );

    if(!oldRefreshToken){
        throw new Error("INVALID_REFRESH_TOKEN");
    }

    if(oldRefreshToken.used_at !== null){
        const session = await sessionRepository.getSessionByIdForUpdate(
            connection,
            oldRefreshToken.session_id
        );

        if(!session){
            throw new Error("INVALID_SESSION")
        }

        await sessionRepository.revokeSession(
            connection,
            session.id
        );

        await connection.commit();
        transactionFinished = true;

        try {
            disconnectSessionSockets(session.id);
        } catch (error) {
            console.error("Failed to disconnect revoked session:", error);
        }

        throw new Error("USED_TOKEN")
    }

     const session = await sessionRepository.getSessionByIdForUpdate(
            connection,
            oldRefreshToken.session_id
        );

    if(!session){
        throw new Error("INVALID_SESSION");
    }

    if(session.revoked_at !== null){
        throw new Error("REVOKED_SESSION");
    }

    if(session.expires_at.getTime() <= Date.now()){
        throw new Error("EXPIRED_SESSION");
    }

    //Отметка токена как помеченного и проверка на ошибку бд
    const marked = await refreshRepository.markRefreshTokenAsUsed(connection,refreshTokenHash);

    if(!marked){
        throw new Error("REFRESH_TOKEN_ALREADY_USED")
    }


    const newRefreshToken = generateRefreshToken();
    const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

    //Новый Refresh Token
    await refreshRepository.createRefreshToken(
        connection,
        {
            sessionId:session.id,
            tokenHash:newRefreshTokenHash
        }
    );

    //Новый Access Token
    const accessToken = generateAccessToken({
        userId:session.user_id,
        sessionId:session.id
    });

    //Получение пользователя для username и email
    const user = await usersRepository.getUserByIdWithConnection(
        connection,
        session.user_id
    );

    if(!user){
        throw new Error("USER_NOT_FOUND")
    }


    await connection.commit();
    transactionFinished = true;

    
    return{
    user:{
        id:session.user_id,
        username:user.username,
        email:user.email
    },
    accessToken,
    refreshToken:newRefreshToken
   }
   } catch(error) {
    if(!transactionFinished){
        await connection.rollback();
    }
    throw error
   } finally {
    connection.release();
   }
};

export async function logoutService(
    refreshToken:string
):Promise<void>{
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const connection = await pool.getConnection();

    let sessionid : string | null = null;
    try{
        await connection.beginTransaction();

        const refreshTokenInDb = await refreshRepository.getRefreshTokenByHash(
            connection,
            refreshTokenHash
        );

        if(!refreshTokenInDb){
            throw new Error("INVALID_REFRESH_TOKEN");
        }

        
        const session = await sessionRepository.getSessionByIdForUpdate(
            connection,
            refreshTokenInDb.session_id
        );

        if(!session){
            throw new Error("INVALID_SESSION")
        }

        await sessionRepository.revokeSession(
            connection,
            session.id
        );

        sessionid = session.id;

        await connection.commit();
    }catch(error){
        await connection.rollback();
        throw error
    }finally{
        connection.release();
    }
    if(sessionid !== null){
        disconnectSessionSockets(sessionid);
    }
}

export async function logoutAllUserSessionsService(
    userId:number
):Promise<void>{
    
    const connection = await pool.getConnection();

    try{
        await connection.beginTransaction();

        await sessionRepository.revokeAllUserSessions(
            connection,
            userId
        );

        await connection.commit();

    }catch(error){
        await connection.rollback();
        throw error;
    }finally{
        connection.release();
    }

    disconnectUserSockets(userId);
}
