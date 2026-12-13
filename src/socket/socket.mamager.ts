import { getIO } from "./socket.server";

export function disconnectUserSockets(
    userId:number
):void{
    getIO()
        .in(`user:${userId}`)
        .disconnectSockets(true)
}

export function disconnectSessionSockets(
    sessionId:string
):void{
    getIO()
        .in(`session:${sessionId}`)
        .disconnectSockets(true)
}