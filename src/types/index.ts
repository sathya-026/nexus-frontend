// src/types/index.ts

export interface Organization {
  id: string;
  name: string;
  plan: string;
  createdAt: string;
}

export interface User {
  id: string;
  orgId: string;
  email: string;
  role: "owner" | "member";
  createdAt: string;
}

export const AgentAccessEnum = {
  PRIVATE: 'private',
  PUBLIC: 'public',
} as const;

export type AgentAccessEnum =
  (typeof AgentAccessEnum)[keyof typeof AgentAccessEnum];

export interface Agent {
  id: string;
  orgId: string;
  name: string;
  systemPrompt: string;
  accessType: AgentAccessEnum;
  llmProvider: string;
  llmModel: string;
  widgetConfig: WidgetConfig;
  allowedDomains: string;
  isActive: boolean;
  createdAt: string;
}

export interface WidgetConfig {
  primaryColor: string;
  position: "bottom-right" | "bottom-left";
  welcomeMessage: string;
  avatarUrl?: string;
}

export interface Document {
  id: string;
  agentId: string;
  name: string;
  description: string;
  fileType: string;
  status: "pending" | "indexing" | "indexed" | "failed";
  chunkCount: number;
  createdAt: string;
}

export interface Tool {
  id: number;
  agentId: string;
  name: string;
  description: string;
  type: string;
  endpointUrl: string;
  httpMethod: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers: { [k: string]: string; } | null;
  parametersSchema: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  agentId: string;
  sessionId: string;
  totalTokens: number;
  messageCount: number;
  status: string;
  startedAt: string;
  lastMessageAt: string;
}

export interface AnalyticsSummary {
  totalConversations: number;
  totalMessages: number;
  totalTokens: number;
  ragHitRate: number;
  toolFailureRate: number;
  avgLatencyMs: number;
  dailyVolume: DailyVolume[];
}

export interface DailyVolume {
  date: string;
  conversations: number;
  tokens: number;
}

// API wrapper types
export interface AuthResponse extends Partial<User> { }

export interface PaginatedMessages {
  messages: Message[];
  nextCursor: number | null;
}

export interface Message {
  id: string;
  conversationId: string;
  sequenceNumber: number;
  role: "user" | "assistant";
  content: string;
  tokensUsed: number;
  latencyMs: number;
  createdAt: string;
}

// ─── Existing types (keep whatever is already here) ───────────────────────────

// ─── Auth ─────────────────────────────────────────────────────────────────────

export type UserRole = 'owner' | 'admin' | 'member';

export interface AuthUser {
  id: string;
  email: string;
  orgId: string;
  role: UserRole;
}

// ─── Team ─────────────────────────────────────────────────────────────────────

export interface TeamMember {
  id: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AgentAccess {
  userId: string;
  fullAccess: boolean;
  agentIds: string[];
}

// ─── Invitations ──────────────────────────────────────────────────────────────

export interface InviteValidation {
  email: string;
  orgName: string;
  role: 'admin' | 'member';
}