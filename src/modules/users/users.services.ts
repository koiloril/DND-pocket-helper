import * as usersRepository from "./users.repository";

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

export async function getPublicUserByIdService(id:number){
    const user = await usersRepository.getPublicUserById(id);

    if(!user){
        throw new Error("USER_NOT_FOUND");
    }

    return user;
}


