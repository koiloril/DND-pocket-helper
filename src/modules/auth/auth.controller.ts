import type { Request, Response } from "express";

import { AuthRequest } from "../../middleware/auth.middleware";
import {
    loginService,
    logoutAllUserSessionsService,
    logoutService,
    refreshTokenService,
    registerUserService
} from "./auth.services";
import {
    loginSchema,
    logoutSchema,
    refreshTokenSchema,
    registerSchema
} from "./auth.validation";


export async function loginController(
    req:Request,
    res:Response
){
    const validation = loginSchema.safeParse(req.body);

    if(!validation.success){
        return res.status(400).json({
            message:"Invalid data",
            errors:validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        })
    }

    try{
        const result = await loginService(validation.data);

        return res.status(200).json({
            message:"Log in success",
            ...result
        })
    }catch(error){
        if(
            error instanceof Error &&
            error.message === "INVALID_CREDENTIALS"
        ){
            return res.status(401).json({
                message:"Invalid email or password"
            })
        }

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}

export async function registerUserController(
    req:Request,
    res:Response
){

    const validation = registerSchema.safeParse(req.body);

    if(!validation.success){
        return res.status(400).json({
            message:"Validation failed",
            errors:validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        })
    }

    try{
        const user = await registerUserService(
            validation.data
        );

        return res.status(201).json({
            message:"User registered successfully",
            ...user
        })

    }catch(error){
        if(error instanceof Error &&
            error.message === "USERNAME_ALREADY_EXISTS"
        ){
            return res.status(409).json({
                message:"Username already exists"
            })
        }
        if(error instanceof Error &&
            error.message === "EMAIL_ALREADY_EXISTS"
        ){
            return res.status(409).json({
                message:"Email already exists"
            })
        }

        console.error("Registration failed:",error);

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}


//Сервис ротации токена

export async function refreshTokenController(
    req:Request,
    res:Response
){
    const validation = refreshTokenSchema.safeParse(req.body);

    if(!validation.success){
        return res.status(400).json({
            message:"Validation failed",
            errors:validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        })
    }

    const refreshToken = validation.data.refreshToken;

    const authErrors = [
    "INVALID_REFRESH_TOKEN",
    "INVALID_SESSION",
    "REVOKED_SESSION",
    "EXPIRED_SESSION",
    "USED_TOKEN",
    "USER_NOT_FOUND",
    "REFRESH_TOKEN_ALREADY_USED"
    ];

    try{
        const result = await refreshTokenService(refreshToken);

        return res.status(200).json({
            message:"Token refreshed successfully",
            ...result
        })

    } catch(error){
        if(
            error instanceof Error &&
            authErrors.includes(error.message)
        ){
            return res.status(401).json({
                message:"Unauthorized"
            })
        }

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}

export async function logoutController(
    req:Request,
    res:Response
){
    const validation = logoutSchema.safeParse(req.body);

    if(!validation.success){
        return res.status(400).json({
            message:"Validation failed",
            errors:validation.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        })
    }

    const authErrors = [
        "INVALID_REFRESH_TOKEN",
        "INVALID_SESSION"
    ];

    try{
        await logoutService(validation.data.refreshToken);

        return res.status(200).json({
            message:"Logged out successfully"
        })

    }catch(error){
        if(
            error instanceof Error &&
            authErrors.includes(error.message)
        ){
            return res.status(401).json({
                message:"Unauthorized"
            })
        }

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}

export async function logoutAllUserSessionsController(
    req:AuthRequest,
    res:Response
){
    const userId = req.userId;

    if(!userId) {
        return res.status(401).json({
            message: "Unauthorized"
        });
    }

    try{
        await logoutAllUserSessionsService(userId);

        return res.status(200).json({
            message:"Logged out from all devices successfully"
        })
    }catch(error){
        console.error("Logout all failed",error)

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}