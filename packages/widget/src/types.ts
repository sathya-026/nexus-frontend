// packages/widget/src/types.ts
// Centralized types for the Nexus widget package

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  steps?: AgentStep[];
}

export type ChatErrorCode =
  | "busy"
  | "rate_limited"
  | "unavailable"
  | "too_long"
  | "refused"
  | "internal";

export interface ChatError {
  message: string;
  code?: ChatErrorCode;
  retryable?: boolean;
  requestId?: string;
}

export interface UseChatOptions {
  agentId: string;
  accessType?: string;
  widgetToken: string | null;
  sessionId: string | null;
  baseUrl?: string;
  agentCoreUrl?: string;
  onSessionExpired?: () => void;
}

export type SseEvent =
  | { type: "start"; conversationId: string }
  | { type: "token"; content: string }
  | { type: "thinking"; content: string }
  | ({ type: "step" } & AgentStep)
  | { type: "done" }
  | {
    type: "error";
    message: string;
    code?: ChatErrorCode;
    retryable?: boolean;
    requestId?: string;
  };

export interface NexusWidgetProps {
  agentId: string;
  baseUrl?: string;
  theme?: "dark" | "light" | "system";
  agentCoreUrl?: string;
  primaryColor?: string;
  position?: "bottom-right" | "bottom-left";
  welcomeMessage?: string;
  agentName?: string;
  endUserId?: string;
}

export interface ChatPanelProps {
  agentName: string;
  messages: ChatMessage[];
  isLoading: boolean;
  error: ChatError | null;
  primaryColor: string;
  welcomeMessage: string;
  onSend: (text: string) => void;
  onRetry: () => void;
  onStop: () => void;
  canStop: boolean;
  onEdit: (messageId: string, text: string) => void;
  onStartNewChat: () => void;
  onClose: () => void;
}

export interface WidgetConfig {
  primaryColor?: string;
  position?: 'bottom-right' | 'bottom-left';
  welcomeMessage?: string;
  agentName?: string;
}

export interface AgentConfig {
  name: string;
  accessType: "public" | "private";
  widgetConfig: WidgetConfig;
}

export interface AgentStep {
  id: string;
  name: string;
  state: "running" | "done" | "failed";
}