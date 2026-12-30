import { FormEvent, useState } from "react";
import { Button } from "./Button";
import { TextField } from "./TextField";
import classes from "./Composer.module.css";

const MAX_LENGTH = 1000;
const COUNTER_FROM = 900;

export function Composer({
  connected,
  onSend,
}: {
  connected: boolean;
  /** Resolves to an error text, or null when the message was accepted. */
  onSend: (text: string) => Promise<string | null>;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending || !connected) return;
    setSending(true);
    const problem = await onSend(text);
    setSending(false);
    setError(problem ?? "");
    // Keep anything typed while the message was on its way.
    if (!problem)
      setText((current) => (current.startsWith(text) ? current.slice(text.length) : current));
  };

  return (
    <div className={classes.composer}>
      {error && (
        <p role="alert" className={`enter ${classes.error}`}>
          {error}
        </p>
      )}
      <form onSubmit={submit} className={classes.form}>
        <TextField
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          placeholder="Message"
          aria-label="Message"
          maxLength={MAX_LENGTH}
          enterKeyHint="send"
          autoComplete="off"
          autoFocus
        />
        <Button
          type="submit"
          className={classes.send}
          disabled={!connected || sending || !text.trim()}
          // Keeps focus in the field, so the mobile keyboard stays open.
          onPointerDown={(e) => e.preventDefault()}
        >
          {sending ? "Sending" : "Send"}
        </Button>
      </form>
      {text.length >= COUNTER_FROM && (
        <p className={classes.counter}>
          {text.length} of {MAX_LENGTH}
        </p>
      )}
    </div>
  );
}
