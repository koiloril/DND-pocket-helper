import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { env } from "../../config/env";

interface AccessTokenPayload{
    userId:number;
    sessionId:string;
}

export function generateAccessToken(
    data:AccessTokenPayload
): string{
    const token = jwt.sign(
        {
            sub: String(data.userId),
            sid:data.sessionId
        },
        env.jwtAccessSecret,
        {
            expiresIn:env.jwtExpiresIn,
            algorithm:"HS256"
        }
    )

    return token;
}

export function generateRefreshToken():string{
    const refreshToken = crypto.randomBytes(64).toString("hex");

    return refreshToken;
}

export function hashRefreshToken(
    refreshToken:string
):string{
    const hash = crypto.createHash("sha256").update(refreshToken).digest("hex");

    return hash;
}