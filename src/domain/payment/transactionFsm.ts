import { TxnState } from '../model/models';

export const ALLOWED_TRANSITIONS: Record<TxnState, readonly TxnState[]> = {
  NOT_STARTED: ['INITIATED'],
  INITIATED: ['AWAITING_CONFIRMATION', 'FAILED', 'UNKNOWN'],
  AWAITING_CONFIRMATION: ['SUCCESS', 'FAILED', 'PENDING', 'REVERSED', 'UNKNOWN'],
  PENDING: ['SUCCESS', 'FAILED', 'REVERSED', 'UNKNOWN'],
  UNKNOWN: ['SUCCESS', 'FAILED', 'PENDING', 'REVERSED'],
  SUCCESS: ['REVERSED'],
  FAILED: [],
  REVERSED: [],
};

export const TERMINAL_STATES: readonly TxnState[] = ['SUCCESS', 'FAILED', 'REVERSED'];
export const RETRY_BLOCKED_STATES: readonly TxnState[] = ['UNKNOWN', 'PENDING'];

export function isTerminalState(state: TxnState): boolean {
  return TERMINAL_STATES.includes(state);
}

/**
 * Safety invariant from ARCHITECTURE.md Section 4:
 * Auto-retry is strictly blocked while a transaction is UNKNOWN or PENDING
 * to prevent accidental double debit.
 */
export function isRetryBlocked(state: TxnState): boolean {
  return RETRY_BLOCKED_STATES.includes(state);
}

export function canTransition(from: TxnState, to: TxnState): boolean {
  if (from === to) {
    return false;
  }
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export interface TransitionResult {
  allowed: boolean;
  from: TxnState;
  to: TxnState;
  error?: string;
}

export function validateTransition(from: TxnState, to: TxnState): TransitionResult {
  if (from === 'INITIATED' && to === 'SUCCESS') {
    return {
      allowed: false,
      from,
      to,
      error:
        'Returning from the dialer cannot move directly to SUCCESS. Transition to AWAITING_CONFIRMATION first.',
    };
  }

  if (!canTransition(from, to)) {
    return {
      allowed: false,
      from,
      to,
      error: `Invalid state transition from ${from} to ${to}.`,
    };
  }

  return { allowed: true, from, to };
}

export function assertTransition(from: TxnState, to: TxnState): TxnState {
  const result = validateTransition(from, to);
  if (!result.allowed) {
    throw new Error(result.error);
  }
  return to;
}

/**
 * Helper used when the app resumes after handing off to the native dialer.
 * Guarantees we never jump directly to SUCCESS.
 */
export function getStateOnDialerReturn(currentState: TxnState): TxnState {
  if (currentState === 'INITIATED') {
    return 'AWAITING_CONFIRMATION';
  }
  return currentState;
}
