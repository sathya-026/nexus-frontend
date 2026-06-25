// packages/widget/src/index.ts
export { NexusWidget } from "./Widget";
export type {
  NexusWidgetProps,
  ChatMessage,
  UseChatOptions,
  ChatPanelProps,
  SseEvent,
} from "./types";
export { useChat } from "./hooks/useChat";