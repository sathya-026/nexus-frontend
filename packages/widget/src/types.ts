// packages/widget/src/types.ts
// Centralized types for the Nexus widget package

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface UseChatOptions {
  agentId: string;
  baseUrl?: string;
  agentCoreUrl?: string;
  endUserId?: string;
}

export type SseEvent =
  | { type: "start"; conversationId: string }
  | { type: "token"; content: string }
  | { type: "done" }
  | { type: "error"; message: string };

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
  error: string | null;
  primaryColor: string;
  welcomeMessage: string;
  onSend: (text: string) => void;
  onReset: () => void;
  onClose: () => void;
}