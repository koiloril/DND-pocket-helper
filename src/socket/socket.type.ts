import type { Server as SocketIOServer } from "socket.io";

import type {
    ChatMessagePayload,
    ChatSendPayload
} from "../modules/chat/chat.types";

export interface SocketData {
    userId: number;
    sessionId: string;
}

export interface RoomJoinPayload {
    roomId: number;
}

export interface ClientToServerEvents {
    "room:join": (data: RoomJoinPayload) => void;
    "chat:send": (data: ChatSendPayload) => void;
}

export interface ServerToClientEvents {
    "room:joined": (data: { roomId: number }) => void;

    "room:error": (data: {
        code: string;
        message: string;
    }) => void;

    "chat:message": (data: ChatMessagePayload) => void;

    "chat:error": (data: {
        code: string;
        message: string;
    }) => void;
}

export type AppSocketServer = SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    any,
    SocketData
>;
