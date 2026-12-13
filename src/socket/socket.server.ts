import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";

import type { SocketData } from "./socket.type";

import { registerSocketHandlers } from "./socket.handlers";
import { registerSocketMiddleware } from "./socket.middleware";


type AppSocketServer = SocketIOServer<any,any,any,SocketData>;

let io: AppSocketServer | null = null;


export function initializeSocket(
    httpServer:HttpServer
):AppSocketServer{
    const socketServer = new SocketIOServer<any , any, any, SocketData>(httpServer);
    registerSocketMiddleware(socketServer);
    registerSocketHandlers(socketServer);

    io = socketServer;

    return socketServer;
}

export function getIO():AppSocketServer{
    if(!io){
        throw new Error("SOCKET_SERVER_NOT_INITIALIZED")
    }

    return io; 
}