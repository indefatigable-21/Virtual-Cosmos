import { useEffect, useRef } from "react";
import React from "react";

const SPEED = 3;
const CANVAS_WIDTH = 1400;
const CANVAS_HEIGHT = 900;
const JOYSTICK_RADIUS = 45;
const KNOB_RADIUS = 18;

export function useTouchMovement({ posRef, onMove, enabled = true }) {
  const activeRef = useRef(false);
  const dirRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);
  const lastEmitRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    const loop = (ts) => {
      const { x: dx, y: dy } = dirRef.current;
      if (activeRef.current && (dx !== 0 || dy !== 0)) {
        let nx = posRef.current.x + dx * SPEED;
        let ny = posRef.current.y + dy * SPEED;
        nx = Math.max(20, Math.min(CANVAS_WIDTH - 20, nx));
        ny = Math.max(20, Math.min(CANVAS_HEIGHT - 20, ny));
        posRef.current = { x: nx, y: ny };
        if (ts - lastEmitRef.current > 33) {
          onMove(nx, ny);
          lastEmitRef.current = ts;
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [enabled, posRef, onMove]);

  return { activeRef, dirRef };
}

export function TouchJoystick({ activeRef, dirRef }) {
  const baseRef = useRef(null);
  const knobRef = useRef(null);
  const touchIdRef = useRef(null);
  const originRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const base = baseRef.current;
    if (!base) return;

    const onTouchStart = (e) => {
      if (touchIdRef.current !== null) return;
      const t = e.changedTouches[0];
      touchIdRef.current = t.identifier;
      originRef.current = { x: t.clientX, y: t.clientY };
      activeRef.current = true;
      e.preventDefault();
    };

    const onTouchMove = (e) => {
      const touch = [...e.changedTouches].find((t) => t.identifier === touchIdRef.current);
      if (!touch) return;

      const dx = touch.clientX - originRef.current.x;
      const dy = touch.clientY - originRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxDist = JOYSTICK_RADIUS - KNOB_RADIUS;
      const clamped = Math.min(dist, maxDist);
      const angle = Math.atan2(dy, dx);
      const nx = Math.cos(angle) * clamped;
      const ny = Math.sin(angle) * clamped;

      if (knobRef.current) {
        knobRef.current.style.transform = `translate(calc(-50% + ${nx}px), calc(-50% + ${ny}px))`;
      }

      const norm = dist > 8 ? 1 : dist / 8;
      dirRef.current = {
        x: Math.cos(angle) * norm,
        y: Math.sin(angle) * norm,
      };
      e.preventDefault();
    };

    const onTouchEnd = (e) => {
      const touch = [...e.changedTouches].find((t) => t.identifier === touchIdRef.current);
      if (!touch) return;
      touchIdRef.current = null;
      activeRef.current = false;
      dirRef.current = { x: 0, y: 0 };
      if (knobRef.current) {
        knobRef.current.style.transform = "translate(-50%, -50%)";
      }
    };

    base.addEventListener("touchstart", onTouchStart, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);

    return () => {
      base.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [activeRef, dirRef]);

  return (
    <div
      ref={baseRef}
      className="absolute bottom-20 left-8 z-40 select-none"
      style={{
        width: JOYSTICK_RADIUS * 2,
        height: JOYSTICK_RADIUS * 2,
        borderRadius: "50%",
        background: "rgba(79,142,247,0.08)",
        border: "1.5px solid rgba(79,142,247,0.25)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        touchAction: "none",
      }}>
      <div
        ref={knobRef}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: KNOB_RADIUS * 2,
          height: KNOB_RADIUS * 2,
          borderRadius: "50%",
          transform: "translate(-50%, -50%)",
          background: "linear-gradient(135deg, #4F8EF7, #7B5CF6)",
          boxShadow: "0 0 16px rgba(79,142,247,0.5)",
          transition: "transform 0.05s",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
