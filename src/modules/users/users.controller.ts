import type { Request, Response } from "express";
import * as userServices from "./users.services";
import { registerSchema } from "./users.validation";

export async function getAllUsers(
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


export async function getUserById(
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

        const user = await userServices.getUserByIdService(id);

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


export async function registerUser(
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
        const user = await userServices.registerUserService(
            validation.data
        );

        return res.status(201).json({
            message:"User regiester successfully",
            user
        })

    }catch(error){
        if(error instanceof Error &&
            error.message === "EMAIL_ALREADY_EXISTS"
        ){
            return res.status(409).json({
                message:"Email already exists"
            })
        }

        if(error instanceof Error &&
            error.message === "USERNAME_ALREADY_EXISTS"
        ){
            return res.status(409).json({
                message:"Username already exists"
            })
        }
        

        console.error("Registration failed:",error);

        return res.status(500).json({
            message:"Internal server error"
        })
    }

}
