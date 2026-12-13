import type { Server as SocketIOServer } from "socket.io";

export function registerSocketHandlers(io: SocketIOServer): void{
    io.on("connection",async (socket) => {
        console.log(`Client connected for socket: ${socket.id}`)
        const userId = socket.data.userId;
        const sessionId  = socket.data.sessionId;

        await Promise.all([
            socket.join(`user:${userId}`),
            socket.join(`session:${sessionId}`)
        ])
        

        

        socket.on("disconnect",(reason) => {
            console.log(`Client ${socket.id} disconnected, reason: ${reason}`)
        })
    })
}