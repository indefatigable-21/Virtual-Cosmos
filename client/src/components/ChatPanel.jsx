import React, { useState, useRef, useEffect, useCallback } from "react";
import { useCosmosStore } from "../store/cosmosStore";

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatPanel({ sendChatMessage }) {
  const [input, setInput] = useState("");
  const [minimized, setMinimized] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const {
    myUser,
    proximityConnections,
    activeRoomId,
    setActiveRoomId,
    chatMessages,
  } = useCosmosStore();

  const connections = [...proximityConnections.values()];
  const activeMessages = (chatMessages.get(activeRoomId) || []);
  const activePeer = proximityConnections.get(activeRoomId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, activeRoomId]);

  const handleSend = useCallback(() => {
    if (!input.trim() || !activeRoomId) return;
    sendChatMessage(activeRoomId, input.trim());
    setInput("");
    inputRef.current?.focus();
  }, [input, activeRoomId, sendChatMessage]);

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Prevent WASD from moving while typing
    e.stopPropagation();
  };

  if (connections.length === 0) return null;

  return (
    <div
      className="chat-panel absolute bottom-4 right-4 flex flex-col glass-bright rounded-2xl overflow-hidden"
      style={{
        width: 320,
        maxHeight: minimized ? 52 : 440,
        transition: "max-height 0.3s cubic-bezier(0.16,1,0.3,1)",
        boxShadow: "0 0 60px rgba(79,142,247,0.12), 0 0 1px rgba(79,142,247,0.3)",
        zIndex: 50,
      }}>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          {/* Connection indicator */}
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
              style={{ boxShadow: "0 0 6px #34d399" }} />
            <span className="text-xs font-display text-cosmos-star/60 uppercase tracking-wide">
              {connections.length} link{connections.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Room tabs if multiple connections */}
          {connections.length > 1 && connections.map((c) => (
            <button
              key={c.roomId}
              onClick={() => setActiveRoomId(c.roomId)}
              className="w-5 h-5 rounded-full text-[9px] font-display font-bold transition-all"
              style={{
                background: activeRoomId === c.roomId
                  ? c.color
                  : "rgba(255,255,255,0.05)",
                color: activeRoomId === c.roomId ? "white" : "rgba(255,255,255,0.3)",
                border: `1px solid ${activeRoomId === c.roomId ? c.color : "transparent"}`,
              }}
              title={c.username}>
              {c.username.slice(0, 1).toUpperCase()}
            </button>
          ))}

          <button
            onClick={() => setMinimized((m) => !m)}
            className="text-cosmos-star/30 hover:text-cosmos-star/70 transition-colors text-xs font-display">
            {minimized ? "▲" : "▼"}
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          {/* Peer info */}
          {activePeer && (
            <div className="px-4 py-2 border-b border-white/5 shrink-0 flex items-center gap-2">
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-display font-bold"
                style={{ background: activePeer.color, boxShadow: `0 0 10px ${activePeer.color}50` }}>
                {activePeer.username.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-body text-cosmos-star/80 leading-none">{activePeer.username}</p>
                <p className="text-[10px] font-body text-cosmos-star/30 mt-0.5">in range · chatting</p>
              </div>
              <div className="ml-auto text-[10px] font-display text-emerald-400/60">● LIVE</div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-0"
            style={{ maxHeight: 260 }}>
            {activeMessages.length === 0 && (
              <div className="text-center py-8">
                <p className="text-cosmos-star/20 text-xs font-body">
                  You're connected! Say hello 👋
                </p>
              </div>
            )}
            {activeMessages.map((msg) => {
              const isMe = myUser && msg.senderId === myUser.userId;
              return (
                <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                  {!isMe && (
                    <span className="text-[10px] font-display mb-1"
                      style={{ color: msg.senderColor }}>
                      {msg.senderName}
                    </span>
                  )}
                  <div
                    className="px-3 py-2 rounded-xl max-w-[240px] break-words"
                    style={{
                      background: isMe
                        ? "linear-gradient(135deg, #4F8EF7, #7B5CF6)"
                        : "rgba(255,255,255,0.06)",
                      borderRadius: isMe ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                    }}>
                    <p className="text-xs font-body text-cosmos-star/90 leading-relaxed">
                      {msg.message}
                    </p>
                  </div>
                  <span className="text-[9px] font-body text-cosmos-star/20 mt-0.5">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-3 py-3 border-t border-white/5 shrink-0 flex items-center gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Message..."
              maxLength={500}
              className="flex-1 bg-white/5 rounded-xl px-3 py-2 text-xs font-body text-cosmos-star/80 placeholder:text-cosmos-star/25 outline-none border border-white/5 focus:border-cosmos-pulse/30 transition-colors"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0"
              style={{
                background: input.trim() ? "linear-gradient(135deg, #4F8EF7, #7B5CF6)" : "rgba(255,255,255,0.05)",
                boxShadow: input.trim() ? "0 0 15px rgba(79,142,247,0.3)" : "none",
              }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13M22 2L15 22L11 13M11 13L2 9L22 2" stroke="white" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" opacity={input.trim() ? 1 : 0.3} />
              </svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
