import { api } from "./axios";
import type { ChatHistoryResponse, SessionKeyResponse } from "./types";

export const conversationApi = {
    fetchHistory: (data: {
        agentId: string;
        orgId: string;
        sessionId: string;
    }) =>
        api
            .post<ChatHistoryResponse>("/chat/history", data)
            .then((r) => r.data),

    fetchSessionKey: (data: { agentId: string; sessionId: string }) =>
        api
            .post<SessionKeyResponse>("/widget/session", data)
            .then((r) => r.data),
};