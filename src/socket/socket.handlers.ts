import type { AppSocketServer } from "./socket.type";

import * as roomServices from "../modules/rooms/rooms.services";

import { joinRoomSchema } from "./socket.validation";

export function registerSocketHandlers(
    io: AppSocketServer
): void {
    io.on("connection", (socket) => {
        console.log(`Client connected for socket: ${socket.id}`);

        const userId = socket.data.userId;
        const sessionId = socket.data.sessionId;

        // Подключение к служебным Socket.IO-комнатам
        const authRoomsReady = Promise.all([
            socket.join(`user:${userId}`),
            socket.join(`session:${sessionId}`)
        ])
            .then(() => true)
            .catch((error) => {
                console.error(
                    "Failed to join authentication rooms:",
                    error
                );

                socket.disconnect(true);

                return false;
            });

        socket.on("room:join", async (data) => {
            // Ждём завершения подключения к служебным комнатам
            const ready = await authRoomsReady;

            if (!ready || !socket.connected) {
                return;
            }

            try {
                const validation = joinRoomSchema.safeParse(data);

                if (!validation.success) {
                    socket.emit("room:error", {
                        code: "VALIDATION_ERROR",
                        message: validation.error.message
                    });

                    return;
                }

                const roomId = validation.data.roomId;

                await roomServices.validateRoomSocketJoinService(
                    roomId,
                    socket.data.userId,

                    // Подключение к игровой комнате
                    async () => {
                        if (!socket.connected) {
                            throw new Error("SOCKET_DISCONNECTED");
                        }

                        await socket.join(`room:${roomId}`);
                    },

                    // Компенсация при ошибке транзакции
                    async () => {
                        await socket.leave(`room:${roomId}`);
                    }
                );

                if (socket.connected) {
                    socket.emit("room:joined", {
                        roomId
                    });
                }
            } catch (error) {
                if (error instanceof Error) {
                    switch (error.message) {
                        case "ROOM_NOT_FOUND":
                            socket.emit("room:error", {
                                code: "ROOM_NOT_FOUND",
                                message: "Room not found"
                            });
                            return;

                        case "ROOM_CLOSED":
                            socket.emit("room:error", {
                                code: "ROOM_CLOSED",
                                message: "Room is closed"
                            });
                            return;

                        case "USER_NOT_IN_ROOM":
                            socket.emit("room:error", {
                                code: "USER_NOT_IN_ROOM",
                                message: "You are not a member of this room"
                            });
                            return;

                        case "SOCKET_DISCONNECTED":
                            return;
                    }
                }

                console.error("Socket room join error:", error);

                if (socket.connected) {
                    socket.emit("room:error", {
                        code: "INTERNAL_ERROR",
                        message: "Internal server error"
                    });
                }
            }
        });

        socket.on("disconnect", (reason) => {
            console.log(
                `Client ${socket.id} disconnected, reason: ${reason}`
            );
        });
    });
}