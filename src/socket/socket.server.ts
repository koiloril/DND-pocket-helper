import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";

import type {
    AppSocketServer,
    ClientToServerEvents,
    ServerToClientEvents,
    SocketData
} from "./socket.type";

import { registerChatSocketHandlers } from "./chat.handlers";
import { registerSocketHandlers } from "./socket.handlers";
import { registerSocketMiddleware } from "./socket.middleware";

let io: AppSocketServer | null = null;

export function initializeSocket(
    httpServer: HttpServer
): AppSocketServer {
    const socketServer = new SocketIOServer<
        ClientToServerEvents,
        ServerToClientEvents,
        any,
        SocketData
    >(httpServer);

    registerSocketMiddleware(socketServer);
    registerSocketHandlers(socketServer);
    registerChatSocketHandlers(socketServer);

    io = socketServer;

    return socketServer;
}

export function getIO(): AppSocketServer {
    if (!io) {
        throw new Error("SOCKET_SERVER_NOT_INITIALIZED");
    }

    return io;
}
