"use client";
import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

export interface ChatMessage {
  id: string;
  username: string;
  text: string;
  createdAt: string;
}

type HistoryState = "loading" | "ready" | "error";

interface ISocketContext {
  /** Resolves to an error text, or null when the message was accepted. */
  sendMessage: (username: string, text: string) => Promise<string | null>;
  messages: ChatMessage[];
  connected: boolean;
  history: HistoryState;
  retryHistory: () => void;
}

// Empty in production: the browser connects to the same domain through the proxy.
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

const SocketContext = React.createContext<ISocketContext | null>(null);

export const useSocket = () => {
  const state = useContext(SocketContext);
  if (!state) throw new Error("useSocket must be used inside SocketProvider");
  return state;
};

// History and live messages can overlap, so merge them by id.
function merge(current: ChatMessage[], incoming: ChatMessage[]) {
  const byId = new Map(current.map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, m));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-500);
}

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const socketRef = useRef<Socket | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [history, setHistory] = useState<HistoryState>("loading");

  const loadHistory = useCallback(async () => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    setHistory((state) => (state === "error" ? "loading" : state));
    try {
      const res = (await socket.timeout(10000).emitWithAck("event:history")) as {
        ok: boolean;
        messages?: ChatMessage[];
      };
      if (!res.ok || !res.messages) return setHistory("error");
      const loaded = res.messages;
      setMessages((prev) => merge(prev, loaded));
      setHistory("ready");
    } catch {
      setHistory("error");
    }
  }, []);

  useEffect(() => {
    const options = { transports: ["websocket"] };
    const socket = SOCKET_URL ? io(SOCKET_URL, options) : io(options);
    socketRef.current = socket;

    // Runs on every (re)connect, so messages missed while offline are loaded.
    socket.on("connect", () => {
      setConnected(true);
      void loadHistory();
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("message", (raw: string) => {
      const message = JSON.parse(raw) as ChatMessage;
      setMessages((prev) => merge(prev, [message]));
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [loadHistory]);

  const sendMessage = useCallback<ISocketContext["sendMessage"]>(async (username, text) => {
    const socket = socketRef.current;
    if (!socket?.connected) return "Not connected";
    try {
      const res = (await socket
        .timeout(10000)
        .emitWithAck("event:message", { username, message: text })) as {
        ok: boolean;
        error?: string;
      };
      return res.ok ? null : res.error ?? "Could not send";
    } catch {
      return "The server did not answer";
    }
  }, []);

  return (
    <SocketContext.Provider
      value={{ sendMessage, messages, connected, history, retryHistory: loadHistory }}
    >
      {children}
    </SocketContext.Provider>
  );
};
