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

export function removeUserFromRoomSockets(
    userId:number,
    roomId:number
):void{
    getIO()
        .in(`user:${userId}`)
        .socketsLeave(`room:${roomId}`)
}

export function removeAllRoomSockets(
    roomId:number
):void{
    getIO()
        .in(`room:${roomId}`)
        .socketsLeave(`room:${roomId}`)
}
