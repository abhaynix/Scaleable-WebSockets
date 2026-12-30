/** Allows `limit` actions in every `windowMs` period. One instance per socket. */
export function createRateLimiter(limit: number, windowMs: number, now = Date.now) {
  let windowStart = now();
  let count = 0;

  return function allow(): boolean {
    const time = now();
    if (time - windowStart >= windowMs) {
      windowStart = time;
      count = 0;
    }
    count += 1;
    return count <= limit;
  };
}
