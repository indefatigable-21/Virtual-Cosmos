import React, { useState, useEffect } from "react";
import { useCosmosStore } from "../store/cosmosStore";

// Generate animated stars
const STARS = Array.from({ length: 120 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 2.5 + 0.5,
  opacity: Math.random() * 0.6 + 0.2,
  duration: Math.random() * 4 + 2,
  delay: Math.random() * 5,
}));

export default function LoginScreen({ onJoin }) {
  const [username, setUsername] = useState("");
  const [focused, setFocused] = useState(false);
  const [animate, setAnimate] = useState(false);
  const connected = useCosmosStore((s) => s.connected);

  useEffect(() => {
    setTimeout(() => setAnimate(true), 100);
  }, []);

  const handleJoin = () => {
    if (!connected) return;
    const name = username.trim() || `Voyager_${Math.floor(Math.random() * 9999)}`;
    onJoin(name);
  };

  const handleKey = (e) => {
    if (e.key === "Enter") handleJoin();
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 40%, #0D1530 0%, #060B1A 55%, #03050F 100%)" }}>

      {/* Stars */}
      <div className="absolute inset-0 pointer-events-none">
        {STARS.map((s) => (
          <div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
              animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
              "--base-opacity": s.opacity,
              "--duration": `${s.duration}s`,
              "--delay": `${s.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Nebula blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="nebula-blob absolute rounded-full opacity-10"
          style={{ width: 600, height: 600, top: "-10%", left: "-10%",
            background: "radial-gradient(circle, #4F8EF7 0%, transparent 70%)" }} />
        <div className="nebula-blob absolute rounded-full opacity-8"
          style={{ width: 500, height: 500, bottom: "-15%", right: "-5%",
            background: "radial-gradient(circle, #7B5CF6 0%, transparent 70%)",
            animationDelay: "7s" }} />
        <div className="nebula-blob absolute rounded-full opacity-6"
          style={{ width: 400, height: 400, top: "20%", right: "10%",
            background: "radial-gradient(circle, #22D3EE 0%, transparent 70%)",
            animationDelay: "13s" }} />
      </div>

      {/* Card */}
      <div
        className="relative z-10 glass-bright rounded-2xl p-10 w-full max-w-md mx-4"
        style={{
          transform: animate ? "translateY(0) scale(1)" : "translateY(30px) scale(0.96)",
          opacity: animate ? 1 : 0,
          transition: "all 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
          boxShadow: "0 0 80px rgba(79, 142, 247, 0.08), 0 0 1px rgba(79, 142, 247, 0.3)",
        }}>

        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="relative mb-5">
            {/* Orbit rings */}
            <div className="absolute inset-0 rounded-full border border-blue-500/20 animate-spin"
              style={{ width: 72, height: 72, animationDuration: "8s" }} />
            <div className="absolute rounded-full border border-purple-500/15"
              style={{ width: 88, height: 88, top: -8, left: -8, animationDuration: "12s" }} />
            {/* Core */}
            <div className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "radial-gradient(circle at 35% 35%, #7B5CF6, #4F8EF7)", boxShadow: "0 0 30px rgba(79, 142, 247, 0.5)" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="3" fill="white" />
                <path d="M12 2 Q18 6 22 12 Q18 18 12 22 Q6 18 2 12 Q6 6 12 2Z" stroke="white" strokeWidth="1" fill="none" opacity="0.6" />
                <circle cx="12" cy="2" r="1.5" fill="white" opacity="0.8" />
                <circle cx="22" cy="12" r="1.5" fill="white" opacity="0.8" />
                <circle cx="12" cy="22" r="1.5" fill="white" opacity="0.8" />
                <circle cx="2" cy="12" r="1.5" fill="white" opacity="0.8" />
              </svg>
            </div>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight"
            style={{ background: "linear-gradient(135deg, #E8F4FF 0%, #4F8EF7 50%, #7B5CF6 100%)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Virtual Cosmos
          </h1>
          <p className="text-cosmos-star/40 font-body text-sm mt-2 tracking-wider uppercase">
            Proximity · Connection · Conversation
          </p>
        </div>

        {/* Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-display text-cosmos-star/40 uppercase tracking-widest mb-2">
              Your Handle
            </label>
            <div
              className="relative rounded-xl overflow-hidden"
              style={{
                border: `1px solid ${focused ? "rgba(79,142,247,0.5)" : "rgba(79,142,247,0.15)"}`,
                transition: "border-color 0.2s",
                boxShadow: focused ? "0 0 20px rgba(79,142,247,0.1)" : "none",
              }}>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onKeyDown={handleKey}
                placeholder="Enter your name..."
                maxLength={24}
                className="w-full bg-transparent py-3.5 px-4 text-cosmos-star/90 font-body text-base outline-none placeholder:text-cosmos-star/25"
              />
            </div>
          </div>

          <button
            onClick={handleJoin}
            disabled={!connected}
            className="w-full py-3.5 rounded-xl font-display text-sm tracking-wider uppercase font-bold relative overflow-hidden group"
            style={{
              background: connected
                ? "linear-gradient(135deg, #4F8EF7 0%, #7B5CF6 100%)"
                : "rgba(79,142,247,0.15)",
              color: connected ? "white" : "rgba(232,244,255,0.3)",
              transition: "all 0.2s",
              boxShadow: connected ? "0 4px 30px rgba(79,142,247,0.35)" : "none",
            }}>
            <span className="relative z-10">
              {connected ? "Enter the Cosmos →" : "Connecting..."}
            </span>
            {connected && (
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: "linear-gradient(135deg, #5B9BFF 0%, #8B6CF7 100%)" }} />
            )}
          </button>
        </div>

        {/* Info */}
        <div className="mt-8 pt-6 border-t border-cosmos-star/5">
          <p className="text-center text-cosmos-star/30 text-xs font-body">
            Move with <kbd className="font-display text-cosmos-star/50 bg-cosmos-star/5 px-1.5 py-0.5 rounded text-xs">WASD</kbd> or{" "}
            <kbd className="font-display text-cosmos-star/50 bg-cosmos-star/5 px-1.5 py-0.5 rounded text-xs">↑↓←→</kbd>
          </p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-orange-400"}`}
              style={{ boxShadow: connected ? "0 0 8px #34d399" : "none" }} />
            <p className="text-cosmos-star/30 text-xs font-body">
              {connected ? "Server connected" : "Connecting to server..."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
