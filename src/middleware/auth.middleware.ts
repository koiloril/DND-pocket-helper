import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { getActiveSessionById } from "../modules/sessions/sessions.repository";

export interface AuthRequest extends Request{
    userId?:number
}

export async function authMiddleware(
    req: AuthRequest,
    res: Response,
    next:NextFunction
){
    const authHeader = req.headers.authorization;

    if(!authHeader){
        return res.status(401).json({
            message:"Authorization header is missing"
        });
    }

    const [scheme,token] = authHeader.trim().split(/\s+/)

    if(scheme !== "Bearer" || !token){
        return res.status(401).json({
            message:"Invalid authorization format"
        })
    }
    let decoded;
    try{
        decoded = jwt.verify(
            token,
            env.jwtAccessSecret,
            {
                algorithms:["HS256"]
            }
        )
    } catch(error){
        return res.status(401).json({
            message:"Invalid or expired token"
        })
    }


    if(
        typeof decoded === "string" || 
        typeof decoded.sub !== "string" ||
        typeof decoded.sid !== "string"
    ){
        return res.status(401).json({
            message:"Invalid token payload"
        })
    }

    const userId = Number(decoded.sub);
    const sessionId = decoded.sid;

    if(!Number.isSafeInteger(userId) || userId <= 0){
        return res.status(401).json({
            message:"Invalid user ID"
        })
    }
    try{
        const session = await getActiveSessionById(sessionId);

        if(!session || session.user_id !== userId){
            return res.status(401).json({
                message:"Unauthorized"
            })
        }
        req.userId = userId;
        return next();
    }catch(error){
        return next(error);
    }
};