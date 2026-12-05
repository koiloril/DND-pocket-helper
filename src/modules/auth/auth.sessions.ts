import crypto from "node:crypto";
import {
    generateRefreshToken,
    hashRefreshToken
} from "./auth.token";

interface SessionCredentials{
    sessionId:string;
    expiresAt:Date;
    refreshToken:string;
    refreshTokenHash:string;
}
export  function createSessionCredentials():SessionCredentials{
    const sessionId = crypto.randomUUID();

    const expiresAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
    );

    const refreshToken = generateRefreshToken();

    const refreshTokenHash = hashRefreshToken(refreshToken);

    return{
        sessionId,
        expiresAt,
        refreshToken,
        refreshTokenHash
    }
}