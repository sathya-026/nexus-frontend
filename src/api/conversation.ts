import type { Message } from "../types";
import { api } from "./axios";

export const conversationApi = {
    fetchHistory: (data: { agentId: string; orgId: string; sessionId: string }) =>
        api.post<{ messages: Message[], conversationId: string }>("/chat/history", data).then((r) => r.data),
    fetchSessionKey: (data: { agentId: string; sessionId: string }) =>
        api.post<{ token: string; expiresAt: string }>("/widget/session", data).then((r) => r.data),
};