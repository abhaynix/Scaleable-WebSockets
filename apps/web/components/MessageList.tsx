import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChatMessage } from "../context/SocketProvider";
import { Button } from "./Button";
import classes from "./MessageList.module.css";

const GROUP_WINDOW_MS = 5 * 60 * 1000;
const BOTTOM_SLACK_PX = 48;

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const continues = (previous: ChatMessage | undefined, next: ChatMessage) =>
  previous?.username === next.username &&
  Date.parse(next.createdAt) - Date.parse(previous.createdAt) < GROUP_WINDOW_MS;

export function MessageList({
  messages,
  username,
  showEmpty,
}: {
  messages: ChatMessage[];
  username: string;
  showEmpty: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  // Messages that are present on mount do not animate in.
  const [initialIds] = useState(() => new Set(messages.map((m) => m.id)));
  const [hasUnread, setHasUnread] = useState(false);
  const last = messages[messages.length - 1];

  const scrollToBottom = () => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    atBottomRef.current = true;
    setHasUnread(false);
  };

  // Follow new messages, unless the user scrolled up to read older ones.
  useLayoutEffect(() => {
    if (atBottomRef.current || last?.username === username) scrollToBottom();
    else setHasUnread(true);
  }, [last?.id, last?.username, username]);

  // The on-screen keyboard shrinks the list: keep the newest message visible.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (atBottomRef.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < BOTTOM_SLACK_PX;
    if (atBottomRef.current) setHasUnread(false);
  };

  return (
    <div className={`enter ${classes.wrapper}`}>
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className={classes.scroller}
        role="log"
        aria-label="Messages"
        tabIndex={0}
      >
        {showEmpty && messages.length === 0 ? (
          <div className={classes.empty}>
            <h2>No messages yet</h2>
            <p>Send the first one.</p>
          </div>
        ) : (
          <ul className={classes.list}>
            {messages.map((m, i) => {
              const own = m.username === username;
              const grouped = continues(messages[i - 1], m);
              return (
                <li
                  key={m.id}
                  className={[
                    classes.item,
                    own ? classes.own : "",
                    grouped ? classes.grouped : "",
                    initialIds.has(m.id) ? "" : "enter",
                  ].join(" ")}
                >
                  {!grouped && (
                    <p className={classes.meta}>
                      {!own && <span className={classes.author}>{m.username}</span>}
                      <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
                    </p>
                  )}
                  <p className={classes.bubble}>{m.text}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className={classes.jump} data-visible={hasUnread}>
        <Button onClick={scrollToBottom}>New messages</Button>
      </div>
    </div>
  );
}
