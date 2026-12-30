"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useSocket } from "../context/SocketProvider";
import classes from "./page.module.css";

const NAME_KEY = "chat-username";

export default function Page() {
  const { sendMessage, messages, connected } = useSocket();
  const [username, setUsername] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setUsername(localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      // storage is blocked: the user just types the name again
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages, username]);

  const saveName = (name: string) => {
    setUsername(name);
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      // ignore
    }
  };

  const join = (e: FormEvent) => {
    e.preventDefault();
    if (nameDraft.trim()) saveName(nameDraft.trim());
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    const problem = await sendMessage(username, text);
    setSending(false);
    setError(problem ?? "");
    if (!problem) setText("");
  };

  return (
    <main className={classes.chat}>
      <header className={classes.header}>
        <h1>Scalable Chat</h1>
        <span className={connected ? classes.online : classes.offline}>
          {connected ? "Connected" : "Connecting..."}
        </span>
      </header>

      {!username ? (
        <form onSubmit={join} className={classes.join}>
          <label htmlFor="name">Choose a username</label>
          <input
            id="name"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            maxLength={30}
            autoFocus
          />
          <button type="submit">Join</button>
        </form>
      ) : (
        <>
          <ul className={classes.messages}>
            {messages.length === 0 && <li className={classes.empty}>No messages yet. Say hello!</li>}
            {messages.map((m) => (
              <li key={m.id} className={m.username === username ? classes.own : classes.message}>
                <small>
                  {m.username} ·{" "}
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
                <p>{m.text}</p>
              </li>
            ))}
            <div ref={bottomRef} />
          </ul>
          {error && (
            <p role="alert" className={classes.error}>
              {error}
            </p>
          )}
          <form onSubmit={send} className={classes.composer}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message..."
              aria-label="Message"
              maxLength={1000}
              autoFocus
            />
            <button type="submit" disabled={!connected || sending || !text.trim()}>
              Send
            </button>
          </form>
          <button className={classes.rename} onClick={() => saveName("")}>
            Chatting as {username} (change)
          </button>
        </>
      )}
    </main>
  );
}
