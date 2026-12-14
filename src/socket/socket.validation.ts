import z from "zod";

export const joinRoomSchema = z.object({
    roomId: z
        .number()
        .int("Room ID must be an integer.")
        .positive("Room ID must be greater than zero.")
})