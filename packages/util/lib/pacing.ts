/**
 * Per-account send pacing: a token bucket sized so that no rolling hour ever carries more than `perHour` sends
 * (default 600, below Meta's ~750/hour). A small burst lets the first DMs go out at once; the refill rate is
 * `(perHour - burst) / hour`, so burst + one hour of refill = `perHour` exactly.
 *
 * State is plain JSON (store it per account); times are epoch milliseconds or Dates.
 */

const HOUR_MS = 3_600_000;
/** Float slack so a send scheduled exactly at `nextSendAt` is always allowed. */
const EPSILON = 1e-9;

export const DEFAULT_PER_HOUR = 600;

export interface PacingState {
  /** Tokens available at `updatedAt` (0..burst). */
  tokens: number;
  /** Epoch ms of the last refill/consume. */
  updatedAt: number;
}

type Instant = Date | number;

const ms = (value: Instant) => (value instanceof Date ? value.getTime() : value);

/** Sends allowed back to back: 1% of the hourly budget, at least 1, at most 10. */
export const burstFor = (perHour: number) => Math.max(1, Math.min(10, Math.floor(perHour / 100)));

const ratePerMs = (perHour: number) => Math.max(perHour - burstFor(perHour), 1) / HOUR_MS;

/** A fresh account: full burst. */
export const initialPacingState = (now: Instant, perHour = DEFAULT_PER_HOUR): PacingState => ({
  tokens: burstFor(perHour),
  updatedAt: ms(now),
});

const tokensAt = (state: PacingState | null | undefined, now: number, perHour: number) => {
  if (!state) return burstFor(perHour);
  const elapsed = Math.max(0, now - state.updatedAt);
  return Math.min(burstFor(perHour), state.tokens + elapsed * ratePerMs(perHour));
};

/** When the `n`-th send from now (1-based) may go out. */
const nthSendAt = (n: number, state: PacingState | null | undefined, now: number, perHour: number) => {
  const tokens = tokensAt(state, now, perHour);
  const missing = n - tokens;
  if (missing <= EPSILON) return now;
  return now + Math.ceil(missing / ratePerMs(perHour));
};

/** Earliest instant the next DM may be sent (`now` when a token is free). */
export const nextSendAt = (state: PacingState | null | undefined, now: Instant, perHour = DEFAULT_PER_HOUR): Date =>
  new Date(nthSendAt(1, state, ms(now), perHour));

/** Records a send at `at` (call after `nextSendAt(...) <= at`). Throws if no token is free: a pacing bug. */
export const consumeSend = (
  state: PacingState | null | undefined,
  at: Instant,
  perHour = DEFAULT_PER_HOUR,
): PacingState => {
  const now = ms(at);
  const tokens = tokensAt(state, now, perHour);
  if (tokens < 1 - EPSILON) throw new Error("pacing: no send token available");
  return { tokens: Math.max(0, tokens - 1), updatedAt: now };
};

/** When the last of `queued` waiting DMs will have been sent, if nothing else is sent meanwhile. */
export const etaFor = (
  queued: number,
  state: PacingState | null | undefined,
  now: Instant,
  perHour = DEFAULT_PER_HOUR,
): Date => {
  const at = ms(now);
  return new Date(queued <= 0 ? at : nthSendAt(queued, state, at, perHour));
};
