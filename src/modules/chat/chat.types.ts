export interface ChatSendPayload {
    roomId: number;
    text: string;
}

export interface ChatMessagePayload {
    id: number;
    roomId: number;
    senderId: number;
    senderUsername: string;
    text: string;
    createdAt: string;
}

export interface ChatHistoryResult {
    messages: ChatMessagePayload[];
    nextBeforeId: number | null;
}
