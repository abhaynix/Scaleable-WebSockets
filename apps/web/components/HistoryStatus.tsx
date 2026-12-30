import { Button } from "./Button";
import classes from "./HistoryStatus.module.css";

export function HistorySkeleton() {
  return (
    <div className={classes.skeleton} role="status" aria-label="Loading messages">
      <span />
      <span />
      <span />
    </div>
  );
}

export function HistoryError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className={`enter ${classes.error}`} role="alert">
      <p>Could not load earlier messages.</p>
      <Button variant="quiet" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
