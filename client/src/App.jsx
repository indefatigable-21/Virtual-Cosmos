import React, { useCallback, useEffect } from "react";
import { useCosmosStore } from "./store/cosmosStore";
import { useSocket } from "./hooks/useSocket";
import { useKeyboardMovement } from "./hooks/useKeyboardMovement";
import { useTouchMovement, TouchJoystick } from "./hooks/useTouchMovement";
import LoginScreen from "./components/LoginScreen";
import CosmosCanvas from "./components/CosmosCanvas";
import ChatPanel from "./components/ChatPanel";
import CosmosHUD from "./components/CosmosHUD";
import Minimap from "./components/Minimap";

export default function App() {
  const { phase, setPhase, myUser, setMyUser, addUser } = useCosmosStore();
  const { joinCosmos, sendMove, sendChatMessage } = useSocket();

  const handleMove = useCallback(
    (x, y) => {
      sendMove(x, y);
      if (myUser) {
        setMyUser({ ...myUser, position: { x, y } });
      }
    },
    [sendMove, myUser, setMyUser]
  );

  const { posRef, setPosition } = useKeyboardMovement({
    onMove: handleMove,
    enabled: phase === "cosmos",
  });

  const { activeRef, dirRef } = useTouchMovement({
    posRef,
    onMove: handleMove,
    enabled: phase === "cosmos",
  });

  // Listen for cosmos_joined event
  const socket = useCosmosStore((s) => s.socket);
  useEffect(() => {
    if (!socket) return;

    const handleCosmosJoined = (data) => {
      setMyUser({
        userId: data.userId,
        username: data.username,
        color: data.color,
        position: data.position,
      });
      setPosition(data.position);

      // Add all existing users
      data.existingUsers?.forEach((u) => {
        addUser(u.socketId, u);
      });

      setPhase("cosmos");
    };

    socket.on("cosmos_joined", handleCosmosJoined);
    return () => socket.off("cosmos_joined", handleCosmosJoined);
  }, [socket, setMyUser, setPosition, addUser, setPhase]);

  const handleJoin = useCallback(
    (username) => {
      joinCosmos(username);
    },
    [joinCosmos]
  );

  return (
    <div className="w-full h-full relative" style={{ background: "#03050F" }}>
      {phase === "login" && <LoginScreen onJoin={handleJoin} />}

      {phase === "cosmos" && (
        <div className="cosmos-canvas-container">
          {/* PixiJS canvas */}
          <CosmosCanvas posRef={posRef} sendMove={sendMove} />

          {/* HUD overlay */}
          <CosmosHUD />

          {/* Minimap */}
          <Minimap />

          {/* Mobile joystick */}
          <TouchJoystick activeRef={activeRef} dirRef={dirRef} />

          {/* Chat panel */}
          <ChatPanel sendChatMessage={sendChatMessage} />
        </div>
      )}
    </div>
  );
}
