"use client";
import { useEffect, useState } from "react";
import { Button } from "../components/Button";
import { Composer } from "../components/Composer";
import { HistoryError, HistorySkeleton } from "../components/HistoryStatus";
import { JoinForm } from "../components/JoinForm";
import { MessageList } from "../components/MessageList";
import { useSocket } from "../context/SocketProvider";
import classes from "./page.module.css";

const NAME_KEY = "chat-username";

export default function Page() {
  const { sendMessage, messages, connected, history, retryHistory } = useSocket();
  // null until the stored name is read, so a returning user never sees the join form flash.
  const [username, setUsername] = useState<string | null>(null);
  const [previousName, setPreviousName] = useState("");

  useEffect(() => {
    let stored = "";
    try {
      stored = localStorage.getItem(NAME_KEY) ?? "";
    } catch {
      // storage is blocked: the user just types the name again
    }
    setUsername(stored);
  }, []);

  const saveName = (name: string) => {
    setPreviousName(username ?? "");
    setUsername(name);
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      // ignore
    }
  };

  const status = connected ? "Connected" : history === "loading" ? "Connecting" : "Reconnecting";

  return (
    <main className={classes.chat}>
      <header className={classes.header}>
        <div className={classes.title}>
          <h1>Scalable Chat</h1>
          <p role="status" className={connected ? classes.online : classes.offline}>
            {status}
          </p>
        </div>
        {username && (
          <Button variant="quiet" className={classes.identity} onClick={() => saveName("")}>
            <span>{username}</span>
            Change
          </Button>
        )}
      </header>

      {username === null ? null : username === "" ? (
        <JoinForm initialName={previousName} onJoin={saveName} />
      ) : (
        <>
          {history === "loading" && messages.length === 0 ? (
            <HistorySkeleton />
          ) : (
            <>
              {history === "error" && <HistoryError onRetry={retryHistory} />}
              <MessageList
                messages={messages}
                username={username}
                showEmpty={history === "ready"}
              />
            </>
          )}
          <Composer connected={connected} onSend={(text) => sendMessage(username, text)} />
        </>
      )}
    </main>
  );
}
