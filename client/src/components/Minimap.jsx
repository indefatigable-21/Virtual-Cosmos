import React, { useRef, useEffect } from "react";
import { useCosmosStore } from "../store/cosmosStore";

const MAP_W = 120;
const MAP_H = 75;
const CANVAS_W = 1400;
const CANVAS_H = 900;
const PROXIMITY_RADIUS = 120;

export default function Minimap() {
  const canvasRef = useRef(null);
  const { myUser, users, proximityConnections } = useCosmosStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    canvas.width = MAP_W * dpr;
    canvas.height = MAP_H * dpr;
    ctx.scale(dpr, dpr);

    let raf;

    const draw = () => {
      ctx.clearRect(0, 0, MAP_W, MAP_H);

      // Background
      ctx.fillStyle = "rgba(6,11,26,0.85)";
      ctx.fillRect(0, 0, MAP_W, MAP_H);

      const toMap = (x, y) => ({
        mx: (x / CANVAS_W) * MAP_W,
        my: (y / CANVAS_H) * MAP_H,
      });

      // Draw other users
      users.forEach((u) => {
        if (!u.position) return;
        const { mx, my } = toMap(u.position.x, u.position.y);
        ctx.beginPath();
        ctx.arc(mx, my, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = u.color || "#4F8EF7";
        ctx.fill();
      });

      // Draw proximity lines
      if (myUser?.position) {
        const { mx: mex, my: mey } = toMap(myUser.position.x, myUser.position.y);

        proximityConnections.forEach((peer) => {
          const peerUser = [...users.values()].find((u) => u.userId === peer.userId);
          if (!peerUser?.position) return;
          const { mx: px, my: py } = toMap(peerUser.position.x, peerUser.position.y);
          ctx.beginPath();
          ctx.strokeStyle = "rgba(34,211,238,0.5)";
          ctx.lineWidth = 0.8;
          ctx.moveTo(mex, mey);
          ctx.lineTo(px, py);
          ctx.stroke();
        });

        // Proximity ring around self
        const ringR = (PROXIMITY_RADIUS / CANVAS_W) * MAP_W;
        ctx.beginPath();
        ctx.arc(mex, mey, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(79,142,247,0.2)";
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // Self dot
        ctx.beginPath();
        ctx.arc(mex, mey, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = myUser.color || "#22D3EE";
        ctx.shadowColor = myUser.color || "#22D3EE";
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [myUser, users, proximityConnections]);

  return (
    <div
      className="absolute bottom-20 right-4 z-30 rounded-xl overflow-hidden"
      style={{
        border: "1px solid rgba(79,142,247,0.15)",
        boxShadow: "0 0 20px rgba(0,0,0,0.4)",
        width: MAP_W,
        height: MAP_H,
      }}>
      <canvas
        ref={canvasRef}
        style={{ width: MAP_W, height: MAP_H, display: "block" }}
      />
      <div className="absolute top-1 left-1.5">
        <span className="text-[8px] font-display text-cosmos-star/25 uppercase tracking-widest">map</span>
      </div>
    </div>
  );
}
