import argon2 from "argon2";

import * as usersRepository from "../users/users.repository";
import type { loginInput, RegiesterInput } from "./auth.validation";

import jwt from "jsonwebtoken";
import { env } from "../../config/env";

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

    const accessToken = jwt.sign(
        {
        sub:String(user.id)
        },
        env.jwtAccessSecret,
        {
            algorithm:"HS256",
            expiresIn:env.jwtExpiresIn
        }
    )

    return{
        accessToken,
        id:user.id,
        username:user.username,
        email:user.email
    }
}

export async function registerUserService(data: RegiesterInput){
    const email = data.email.toLowerCase();

    const existingEmail = await usersRepository.getUserByEmail(email);

    if(existingEmail){
        throw new Error("EMAIL_ALREADY_EXISTS")
    }

    const existingUsername = await usersRepository.getUserByUsername(data.username);

    if(existingUsername){
        throw new Error("USERNAME_ALREADY_EXISTS")
    }

    const passwordHash = await argon2.hash(data.password,{
        type:argon2.argon2id
    })

    const userId = await usersRepository.createUser(
        data.username,
        email,
        passwordHash
    );

    const accessToken = jwt.sign(
        {
        sub:String(userId)
        },
        env.jwtAccessSecret,
        {
            algorithm:"HS256",
            expiresIn:env.jwtExpiresIn
        }
    )

    return {
        id:userId,
        username: data.username,
        email: email
    }
}
