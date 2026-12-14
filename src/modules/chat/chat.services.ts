import type { PoolConnection } from "mysql2/promise";

import { pool } from "../../database/pool";
import * as roomsRepository from "../rooms/rooms.repository";
import * as chatRepository from "./chat.repository";

import type {
    ChatHistoryResult,
    ChatMessagePayload
} from "./chat.types";

interface SendChatMessageData {
    roomId: number;
    userId: number;
    text: string;
}

interface GetChatHistoryData {
    roomId: number;
    userId: number;
    beforeId?: number;
    limit: number;
}

function mapChatMessage(row: {
    id: number;
    room_id: number;
    sender_id: number;
    sender_username: string;
    message_text: string;
    created_at: Date;
}): ChatMessagePayload {
    return {
        id: row.id,
        roomId: row.room_id,
        senderId: row.sender_id,
        senderUsername: row.sender_username,
        text: row.message_text,
        createdAt: row.created_at.toISOString()
    };
}

async function rollbackSafely(connection: PoolConnection): Promise<void> {
    try {
        await connection.rollback();
    } catch (rollbackError) {
        console.error("Chat transaction rollback failed:", rollbackError);
    }
}

export async function sendChatMessageService(
    data: SendChatMessageData
): Promise<ChatMessagePayload> {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Lock the room row. This serializes sending against room close/delete.
        const room = await roomsRepository.getRoomByIdForUpdate(
            connection,
            data.roomId
        );

        if (!room) {
            throw new Error("ROOM_NOT_FOUND");
        }

        if (room.status !== "OPEN") {
            throw new Error("ROOM_CLOSED");
        }

        const membership = await roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if (!membership || membership.room_id !== data.roomId) {
            throw new Error("USER_NOT_IN_ROOM");
        }

        const messageId = await chatRepository.createChatMessage(
            connection,
            {
                roomId: data.roomId,
                senderId: data.userId,
                text: data.text
            }
        );

        const message = await chatRepository.getChatMessageById(
            connection,
            messageId
        );

        if (!message) {
            throw new Error("CHAT_MESSAGE_NOT_FOUND");
        }

        await connection.commit();

        return mapChatMessage(message);
    } catch (error) {
        await rollbackSafely(connection);
        throw error;
    } finally {
        connection.release();
    }
}

export async function getChatHistoryService(
    data: GetChatHistoryData
): Promise<ChatHistoryResult> {
    const connection = await pool.getConnection();

    try {
        const room = await roomsRepository.getRoomById(
            connection,
            data.roomId
        );

        if (!room) {
            throw new Error("ROOM_NOT_FOUND");
        }

        if (room.status !== "OPEN") {
            throw new Error("ROOM_CLOSED");
        }

        const membership = await roomsRepository.getRoomMemberByUserId(
            connection,
            data.userId
        );

        if (!membership || membership.room_id !== data.roomId) {
            throw new Error("USER_NOT_IN_ROOM");
        }

        const rows = await chatRepository.getChatMessagesByRoom(
            connection,
            data.roomId,
            data.beforeId,
            data.limit
        );

        const hasMore = rows.length > data.limit;
        const page = rows.slice(0, data.limit);
        const nextBeforeId = hasMore && page.length > 0
            ? page[page.length - 1].id
            : null;

        // SQL returns newest-first for pagination; API returns oldest-first
        // inside the selected page, which is convenient for chat screens.
        return {
            messages: page.reverse().map(mapChatMessage),
            nextBeforeId
        };
    } finally {
        connection.release();
    }
}
