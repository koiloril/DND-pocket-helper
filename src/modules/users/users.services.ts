import argon2 from "argon2";
import * as usersRepository from "./users.repository";
import type { RegiesterInput } from "./users.validation";

export async function getAllUsersService(){
    const users = await usersRepository.getAllUsers();

    return users;
}

export async function getUserByIdService(id:number){
    const user = await usersRepository.getUserById(id);

    if(!user){
        throw new Error("USER_NOT_FOUND");
    }

    return user;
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

    return {
        id:userId,
        username: data.username,
        email: email
    }
}

