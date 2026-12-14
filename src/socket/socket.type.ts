import type { Server as SocketIOServer } from "socket.io";


export interface SocketData {
    userId:number;
    sessionId:string;
}

export interface RoomJoinPayload{
    roomId:number;
}

export interface ClientToServerEvents{
    "room:join": (data: RoomJoinPayload) => void;
}

export interface ServerToClientEvents{
    "room:joined":(data: {roomId: number}) => void;
    "room:error":(data:{
        code:string,
        message:string
    }) => void;
}

export type AppSocketServer = SocketIOServer<
    ClientToServerEvents,
    ServerToClientEvents,
    any,
    SocketData
>;