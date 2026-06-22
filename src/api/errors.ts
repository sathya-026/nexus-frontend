import { isAxiosError } from "axios";

const DEFAULT_MESSAGES: Record<number, string> = {
  401: "Your session has expired. Please log in again.",
  403: "You don't have permission to do that.",
  404: "That item no longer exists — it may have already been deleted.",
  409: "This conflicts with the current state. Try refreshing the page.",
};

const NETWORK_ERROR_MESSAGE = "Network error. Check your connection and try again.";
const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

export function getErrorMessage(
  error: unknown,
  overrides?: Partial<Record<number, string>>
): string {
  if (!isAxiosError(error)) return FALLBACK_MESSAGE;
  if (!error.response) return NETWORK_ERROR_MESSAGE;

  const status = error.response.status;
  return overrides?.[status] ?? DEFAULT_MESSAGES[status] ?? FALLBACK_MESSAGE;
}