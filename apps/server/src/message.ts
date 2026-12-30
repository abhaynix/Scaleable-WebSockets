import { randomUUID } from "crypto";

export const MAX_MESSAGE_LENGTH = 1000;
export const MAX_USERNAME_LENGTH = 30;

export interface ChatMessage {
  id: string;
  username: string;
  text: string;
  createdAt: string;
}

// Postgres cannot store the NUL character, so it is removed here.
const clean = (value: unknown): string =>
  typeof value === "string" ? value.replace(/\u0000/g, "").trim() : "";

/** Builds a message from untrusted client input. Returns an error string if invalid. */
export function createMessage(payload: unknown): ChatMessage | string {
  const input = (payload ?? {}) as { message?: unknown; username?: unknown };
  const text = clean(input.message);
  const username = clean(input.username);

  if (!username) return "Username is required";
  if (username.length > MAX_USERNAME_LENGTH) return "Username is too long";
  if (!text) return "Message is empty";
  if (text.length > MAX_MESSAGE_LENGTH) return "Message is too long";

  return { id: randomUUID(), username, text, createdAt: new Date().toISOString() };
}

/** Parses a message read back from Kafka. Returns null if it is not a valid message. */
export function parseMessage(raw: string): ChatMessage | null {
  try {
    const m = JSON.parse(raw) as Partial<ChatMessage> | null;
    if (!m || !m.id || !m.username || !m.text || !m.createdAt) return null;
    if (Number.isNaN(Date.parse(m.createdAt))) return null;
    return m as ChatMessage;
  } catch {
    return null;
  }
}
