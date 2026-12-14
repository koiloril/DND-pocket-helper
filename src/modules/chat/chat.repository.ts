import type {
    PoolConnection,
    ResultSetHeader,
    RowDataPacket
} from "mysql2/promise";

interface ChatMessageRow extends RowDataPacket {
    id: number;
    room_id: number;
    sender_id: number;
    sender_username: string;
    message_text: string;
    created_at: Date;
}

interface CreateChatMessageData {
    roomId: number;
    senderId: number;
    text: string;
}

export async function createChatMessage(
    connection: PoolConnection,
    data: CreateChatMessageData
): Promise<number> {
    const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO chat_messages (
            room_id,
            sender_id,
            message_text
        )
        VALUES (?, ?, ?)`,
        [data.roomId, data.senderId, data.text]
    );

    return result.insertId;
}

export async function getChatMessageById(
    connection: PoolConnection,
    messageId: number
): Promise<ChatMessageRow | null> {
    const [rows] = await connection.execute<ChatMessageRow[]>(
        `SELECT
            cm.id,
            cm.room_id,
            cm.sender_id,
            u.username AS sender_username,
            cm.message_text,
            cm.created_at
        FROM chat_messages cm
        INNER JOIN users u ON u.id = cm.sender_id
        WHERE cm.id = ?
        LIMIT 1`,
        [messageId]
    );

    return rows[0] ?? null;
}

export async function getChatMessagesByRoom(
    connection: PoolConnection,
    roomId: number,
    beforeId: number | undefined,
    limit: number
): Promise<ChatMessageRow[]> {
    const cursorCondition = beforeId === undefined
        ? ""
        : "AND cm.id < ?";

    const values: number[] = beforeId === undefined
        ? [roomId, limit + 1]
        : [roomId, beforeId, limit + 1];

    const [rows] = await connection.execute<ChatMessageRow[]>(
        `SELECT
            cm.id,
            cm.room_id,
            cm.sender_id,
            u.username AS sender_username,
            cm.message_text,
            cm.created_at
        FROM chat_messages cm
        INNER JOIN users u ON u.id = cm.sender_id
        WHERE cm.room_id = ?
            ${cursorCondition}
        ORDER BY cm.id DESC
        LIMIT ?`,
        values
    );

    return rows;
}
