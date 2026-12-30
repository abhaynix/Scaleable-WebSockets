import { CSSProperties, FormEvent, useState } from "react";
import { Button } from "./Button";
import { TextField } from "./TextField";
import classes from "./JoinForm.module.css";

const step = (index: number) => ({ "--step": index }) as CSSProperties;

export function JoinForm({
  initialName,
  onJoin,
}: {
  initialName: string;
  onJoin: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onJoin(name.trim());
  };

  return (
    <form onSubmit={submit} className={classes.join}>
      <div className="enter" style={step(0)}>
        <h2>Join the chat</h2>
        <p>Other people see this name next to your messages.</p>
      </div>
      <div className={`enter ${classes.field}`} style={step(1)}>
        <label htmlFor="name">Username</label>
        <TextField
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          autoComplete="nickname"
          autoFocus
        />
      </div>
      <div className="enter" style={step(2)}>
        <Button type="submit" className={classes.submit} disabled={!name.trim()}>
          Join
        </Button>
      </div>
    </form>
  );
}
