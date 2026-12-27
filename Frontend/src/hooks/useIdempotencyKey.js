import { useCallback, useRef, useState } from "react";
import { v7 as uuidv7 } from "uuid";

/**
 * Manages a UUIDv7 idempotency key for a single financial attempt.
 * Keeps the same key across retries/double-clicks until explicitly rotated
 * (after success or when form inputs change).
 */
export function useIdempotencyKey() {
  const keyRef = useRef("");
  const [key, setKey] = useState("");

  /** Returns the active key, generating one only if none exists yet. */
  const ensureKey = useCallback(() => {
    if (!keyRef.current) {
      const next = uuidv7();
      keyRef.current = next;
      setKey(next);
    }
    return keyRef.current;
  }, []);

  /** Forces generation of a brand-new UUIDv7 key. */
  const rotateKey = useCallback(() => {
    const next = uuidv7();
    keyRef.current = next;
    setKey(next);
    return next;
  }, []);

  /** Clears the current key so the next attempt generates a fresh one. */
  const clearKey = useCallback(() => {
    keyRef.current = "";
    setKey("");
  }, []);

  return {
    idempotencyKey: key,
    idempotencyKeyRef: keyRef,
    ensureKey,
    rotateKey,
    clearKey,
  };
}
