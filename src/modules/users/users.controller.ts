import type { Request, Response } from "express";
import * as userServices from "./users.services";

import type { AuthRequest } from "../../middleware/auth.middleware";

export async function getAllUsersController(
    req:Request,
    res:Response
) {
    try{

        const users = await userServices.getAllUsersService();

        return res.status(200).json({
            users
        })

    }catch(error){
        console.log("Failed to get users", error);

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}


export async function getUserByIdController(
    req:Request,
    res:Response
){
    try{
        const id = Number(req.params.id);

        if(!Number.isSafeInteger(id) || id <=0){
            return res.status(400).json({
                message:"Invalid user ID"
            })
        }

        const user = await userServices.getPublicUserByIdService(id);

        return res.status(200).json({
            user
        });

    } catch(error){

        if(error instanceof Error &&
            error.message === "USER_NOT_FOUND"
        ){
            return res.status(404).json({
                message:"User not found"
            });
        }

        console.log("Failed to get user", error);

        return res.status(500).json({
            message:"Internal server error"
        })
    }
}


export async function getMyProfileController(
    req:AuthRequest,
    res:Response
){
    try{
        const user = await userServices.getUserByIdService(req.userId!)

            return res.status(200).json({
                user
            })
    }catch(error){
        console.error("Failed to get profile:", error);

        if(
            error instanceof Error &&
            error.message === "USER_NOT_FOUND"
        ){
            return res.status(404).json({
                message:"User not found"
            })
        }
        
        return res.status(500).json({
            message:"Internal server error"
        })
    } 
}
