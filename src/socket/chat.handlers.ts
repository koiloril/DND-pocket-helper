import type { AppSocketServer } from "./socket.type";

import { sendChatMessageService } from "../modules/chat/chat.services";
import { chatSendSchema } from "../modules/chat/chat.validation";

export function registerChatSocketHandlers(
    io: AppSocketServer
): void {
    io.on("connection", (socket) => {
        socket.on("chat:send", async (data) => {
            const validation = chatSendSchema.safeParse(data);

            if (!validation.success) {
                socket.emit("chat:error", {
                    code: "VALIDATION_ERROR",
                    message: validation.error.issues
                        .map(issue => issue.message)
                        .join(", ")
                });
                return;
            }

            const { roomId, text } = validation.data;
            const socketRoom = `room:${roomId}`;

            // A socket must first complete room:join. Database membership is
            // checked again in the service before the message is persisted.
            if (!socket.rooms.has(socketRoom)) {
                socket.emit("chat:error", {
                    code: "NOT_JOINED_TO_ROOM",
                    message: "Join the room before sending messages"
                });
                return;
            }

            try {
                const message = await sendChatMessageService({
                    roomId,
                    userId: socket.data.userId,
                    text
                });

                // Send to every socket currently in the room, including sender.
                io.to(socketRoom).emit("chat:message", message);
            } catch (error) {
                if (error instanceof Error) {
                    switch (error.message) {
                        case "ROOM_NOT_FOUND":
                            socket.emit("chat:error", {
                                code: "ROOM_NOT_FOUND",
                                message: "Room not found"
                            });
                            return;

                        case "ROOM_CLOSED":
                            socket.emit("chat:error", {
                                code: "ROOM_CLOSED",
                                message: "Room is closed"
                            });
                            return;

                        case "USER_NOT_IN_ROOM":
                            socket.emit("chat:error", {
                                code: "USER_NOT_IN_ROOM",
                                message: "You are not a member of this room"
                            });
                            return;
                    }
                }

                console.error("Socket chat send error:", error);

                if (socket.connected) {
                    socket.emit("chat:error", {
                        code: "INTERNAL_ERROR",
                        message: "Internal server error"
                    });
                }
            }
        });
    });
}
