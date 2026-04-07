import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { useCosmosStore } from "../store/cosmosStore";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:3001";

export function useSocket() {
  const socketRef = useRef(null);
  const {
    setSocket,
    setConnected,
    myUser,
    addUser,
    removeUser,
    updateUserPosition,
    addProximityConnection,
    removeProximityConnection,
    addChatMessage,
    addNotification,
    setActiveRoomId,
    proximityConnections,
  } = useCosmosStore();

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });
    socketRef.current = socket;
    setSocket(socket);

    socket.on("connect", () => {
      setConnected(true);
      console.log("[Socket] Connected:", socket.id);
    });

    socket.on("disconnect", () => {
      setConnected(false);
      console.log("[Socket] Disconnected");
    });

    // Another user joined
    socket.on("user_joined", (data) => {
      addUser(data.socketId, {
        userId: data.userId,
        username: data.username,
        position: data.position,
        color: data.color,
        socketId: data.socketId,
      });
      addNotification(`${data.username} entered the cosmos`, "join");
    });

    // User moved
    socket.on("user_moved", (data) => {
      updateUserPosition(data.socketId, data.position);
    });

    // User left
    socket.on("user_left", (data) => {
      const { users } = useCosmosStore.getState();
      const user = [...users.values()].find((u) => u.userId === data.userId);
      if (user) {
        addNotification(`${user.username} left the cosmos`, "leave");
      }
      removeUser(data.socketId);
    });

    // Proximity: connection formed
    socket.on("proximity_connect", (data) => {
      addProximityConnection(data.roomId, {
        socketId: data.socketId,
        userId: data.userId,
        username: data.username,
        color: data.color,
        roomId: data.roomId,
      });
      addNotification(`Connected with ${data.username}`, "connect");

      // Auto-set active room if this is the first connection
      const { proximityConnections: conns, activeRoomId } = useCosmosStore.getState();
      if (!activeRoomId) {
        setActiveRoomId(data.roomId);
      }

      // Subscribe to chat events for this room
      socket.on(`chat_${data.roomId}`, (msg) => {
        addChatMessage(data.roomId, msg);
      });
    });

    // Proximity: connection broken
    socket.on("proximity_disconnect", (data) => {
      const { proximityConnections: conns, activeRoomId } = useCosmosStore.getState();
      const peer = conns.get(data.roomId);
      if (peer) {
        addNotification(`Disconnected from ${peer.username}`, "disconnect");
      }

      removeProximityConnection(data.roomId);
      socket.off(`chat_${data.roomId}`);

      // Switch active room if current one was disconnected
      if (activeRoomId === data.roomId) {
        const { proximityConnections: remaining } = useCosmosStore.getState();
        const firstRemaining = [...remaining.keys()][0] || null;
        setActiveRoomId(firstRemaining);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const joinCosmos = (username) => {
    if (socketRef.current) {
      socketRef.current.emit("join_cosmos", { username });
    }
  };

  const sendMove = (x, y) => {
    if (socketRef.current) {
      socketRef.current.emit("move", { x, y });
    }
  };

  const sendChatMessage = (roomId, message) => {
    if (socketRef.current) {
      socketRef.current.emit("chat_message", { roomId, message });
    }
  };

  return { joinCosmos, sendMove, sendChatMessage };
}
