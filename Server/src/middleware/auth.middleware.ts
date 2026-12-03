import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface AuthRequest extends Request{
    userId?:number
}

export function authMiddleware(
    req: AuthRequest,
    res: Response,
    next:NextFunction
){
    const authHeader = req.headers.authorization;

    if(!authHeader){
        return res.status(400).json({
            message:"Authorization header is missing"
        });
    }

    const [scheme,token] = authHeader.trim().split(/\s+/)

    if(scheme !== "Bearer" || !token){
        return res.status(401).json({
            message:" Invalid authorization format"
        })
    }

    try{
        const decodec = jwt.verify(
            token,
            env.jwtAccessSecret,
            {
                algorithms:["HS256"]
            }
        )

        if(typeof decodec === "string" || !decodec.sub){
            return res.status(401).json({
                message:"Invalid token payload"
            })
        }

        const userId = Number(decodec.sub);

        if(!Number.isSafeInteger(userId) || userId <= 0){
            return res.status(401).json({
                message:"Ivalid user ID"
            })
        }

        req.userId = userId;

        return next();
    } catch(error){
        return res.status(401).json({
            message:"Invalid or expired token"
        })
    }
};