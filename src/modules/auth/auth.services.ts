import argon2 from "argon2";
import * as userRepository from "../users/users.repository";
import { loginInput } from "./auth.validation";

import jwt from "jsonwebtoken";
import { env } from "../../config/env";

export async function loginService(data:loginInput){
    const email = data.email.toLowerCase();

    const user = await userRepository.getUserByEmailWithPassword(email);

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