let active = false;

/** Current worker only: the exact slot revision remains stable across the sibling DB mutation. */
export function tryAcquireChatGptLocalMutationFlight(): (() => void) | undefined {
  if (active) return;
  active = true;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    active = false;
  };
}
