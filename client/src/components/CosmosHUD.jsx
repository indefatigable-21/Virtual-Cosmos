import React from "react";
import { useCosmosStore } from "../store/cosmosStore";

export default function CosmosHUD() {
  const { myUser, users, proximityConnections, notifications, connected } = useCosmosStore();

  const onlineCount = users.size + 1; // +1 for self
  const connCount = proximityConnections.size;

  return (
    <>
      {/* Top-left HUD */}
      <div className="absolute top-4 left-4 z-30 flex flex-col gap-2">
        {/* Brand */}
        <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-3">
          <div className="w-6 h-6 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #4F8EF7, #7B5CF6)", boxShadow: "0 0 12px rgba(79,142,247,0.4)" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="3" fill="white" />
              <path d="M12 2Q18 6 22 12Q18 18 12 22Q6 18 2 12Q6 6 12 2Z" stroke="white" strokeWidth="1.5" fill="none" />
            </svg>
          </div>
          <span className="font-display text-sm text-cosmos-star/80 tracking-wide">Virtual Cosmos</span>
        </div>

        {/* Stats */}
        <div className="glass rounded-xl px-4 py-3">
          <div className="flex items-center gap-4">
            <Stat label="Online" value={onlineCount} color="#4F8EF7" icon="●" />
            <div className="w-px h-8 bg-white/5" />
            <Stat label="Linked" value={connCount} color={connCount > 0 ? "#22D3EE" : "#E8F4FF"} icon="⟷" pulse={connCount > 0} />
          </div>
        </div>

        {/* My user info */}
        {myUser && (
          <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-display font-bold"
              style={{ background: myUser.color, boxShadow: `0 0 10px ${myUser.color}50` }}>
              {myUser.username.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-xs font-body text-cosmos-star/70 leading-none">{myUser.username}</p>
              <p className="text-[9px] font-body text-cosmos-star/30 mt-0.5">
                {Math.round(myUser.position?.x || 0)}, {Math.round(myUser.position?.y || 0)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-left: Controls */}
      <div className="absolute bottom-4 left-4 z-30 glass rounded-xl px-4 py-3">
        <p className="text-[10px] font-display text-cosmos-star/30 uppercase tracking-widest mb-2">Controls</p>
        <div className="flex flex-col gap-1">
          <ControlRow keys={["W", "A", "S", "D"]} label="Move" />
          <ControlRow keys={["↑", "↓", "←", "→"]} label="Move (alt)" />
        </div>
      </div>

      {/* Active connections list */}
      {connCount > 0 && (
        <div className="absolute top-4 right-4 z-30 glass rounded-xl px-4 py-3 min-w-44">
          <p className="text-[10px] font-display text-cosmos-aurora/60 uppercase tracking-widest mb-2 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"
              style={{ boxShadow: "0 0 6px #34d399" }} />
            Active Links
          </p>
          {[...useCosmosStore.getState().proximityConnections.values()].map((peer) => (
            <ActiveLink key={peer.roomId} peer={peer} />
          ))}
        </div>
      )}

      {/* Connection status dot */}
      <div className="absolute top-4 right-4 z-30" style={{ display: connCount > 0 ? "none" : "block" }}>
        <div className="glass rounded-full px-3 py-1.5 flex items-center gap-1.5">
          <div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-orange-400"}`}
            style={{ boxShadow: connected ? "0 0 6px #34d399" : "none" }} />
          <span className="text-[10px] font-display text-cosmos-star/40 uppercase tracking-wide">
            {connected ? "Live" : "Reconnecting..."}
          </span>
        </div>
      </div>

      {/* Notifications */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex flex-col-reverse gap-2 items-center pointer-events-none">
        {notifications.slice(-3).map((n) => (
          <Notification key={n.id} notif={n} />
        ))}
      </div>
    </>
  );
}

function Stat({ label, value, color, icon, pulse }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className="flex items-center gap-1">
        <span className="text-[10px]" style={{ color, filter: pulse ? `drop-shadow(0 0 4px ${color})` : "none" }}>
          {icon}
        </span>
        <span className="font-display text-lg font-bold" style={{ color }}>
          {value}
        </span>
      </div>
      <span className="text-[9px] font-body text-cosmos-star/30 uppercase tracking-wider">{label}</span>
    </div>
  );
}

function ControlRow({ keys, label }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1">
        {keys.map((k) => (
          <kbd key={k} className="w-5 h-5 glass rounded text-[9px] font-display text-cosmos-star/50 flex items-center justify-center">
            {k}
          </kbd>
        ))}
      </div>
      <span className="text-[10px] font-body text-cosmos-star/30">{label}</span>
    </div>
  );
}

function ActiveLink({ peer }) {
  return (
    <div className="flex items-center gap-2 mb-1.5">
      <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-display font-bold shrink-0"
        style={{ background: peer.color, boxShadow: `0 0 8px ${peer.color}60` }}>
        {peer.username.slice(0, 1).toUpperCase()}
      </div>
      <span className="text-xs font-body text-cosmos-star/60 truncate">{peer.username}</span>
      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
        style={{ boxShadow: "0 0 4px #34d399" }} />
    </div>
  );
}

function Notification({ notif }) {
  const colors = {
    join: "#4F8EF7",
    leave: "#F43F5E",
    connect: "#22D3EE",
    disconnect: "#F59E0B",
    info: "#7B5CF6",
  };
  const color = colors[notif.type] || colors.info;

  return (
    <div
      className="glass rounded-full px-4 py-2 flex items-center gap-2 text-xs font-body"
      style={{
        borderColor: `${color}30`,
        animation: "chat-in 0.2s ease-out forwards",
        maxWidth: 300,
      }}>
      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      <span style={{ color: `${color}CC` }}>{notif.text}</span>
    </div>
  );
}
