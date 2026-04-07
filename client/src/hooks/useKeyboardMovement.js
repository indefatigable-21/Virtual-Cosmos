import { useEffect, useRef, useCallback } from "react";

const SPEED = 3;
const CANVAS_WIDTH = 1400;
const CANVAS_HEIGHT = 900;

export function useKeyboardMovement({ onMove, enabled = true }) {
  const keysRef = useRef(new Set());
  const posRef = useRef({ x: 400, y: 300 });
  const rafRef = useRef(null);
  const lastEmitRef = useRef(0);

  const setPosition = useCallback((pos) => {
    posRef.current = pos;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
      }
    };

    const handleKeyUp = (e) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    const loop = (timestamp) => {
      const keys = keysRef.current;
      let { x, y } = posRef.current;
      let moved = false;

      if (keys.has("w") || keys.has("arrowup")) { y -= SPEED; moved = true; }
      if (keys.has("s") || keys.has("arrowdown")) { y += SPEED; moved = true; }
      if (keys.has("a") || keys.has("arrowleft")) { x -= SPEED; moved = true; }
      if (keys.has("d") || keys.has("arrowright")) { x += SPEED; moved = true; }

      if (moved) {
        x = Math.max(20, Math.min(CANVAS_WIDTH - 20, x));
        y = Math.max(20, Math.min(CANVAS_HEIGHT - 20, y));
        posRef.current = { x, y };

        // Throttle network emissions to ~30fps
        if (timestamp - lastEmitRef.current > 33) {
          onMove(x, y);
          lastEmitRef.current = timestamp;
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled, onMove]);

  return { posRef, setPosition };
}
