import { create } from "zustand";

export const useCosmosStore = create((set, get) => ({
  // Connection state
  socket: null,
  connected: false,
  setSocket: (socket) => set({ socket }),
  setConnected: (connected) => set({ connected }),

  // My user state
  myUser: null,
  setMyUser: (user) => set({ myUser: user }),

  // Other users in the cosmos
  users: new Map(), // socketId → { userId, username, position, color }
  addUser: (socketId, userData) =>
    set((state) => {
      const next = new Map(state.users);
      next.set(socketId, userData);
      return { users: next };
    }),
  removeUser: (socketId) =>
    set((state) => {
      const next = new Map(state.users);
      next.delete(socketId);
      return { users: next };
    }),
  updateUserPosition: (socketId, position) =>
    set((state) => {
      const next = new Map(state.users);
      const user = next.get(socketId);
      if (user) next.set(socketId, { ...user, position });
      return { users: next };
    }),

  // Proximity connections
  // Map: roomId → { socketId, userId, username, color }
  proximityConnections: new Map(),
  addProximityConnection: (roomId, peerData) =>
    set((state) => {
      const next = new Map(state.proximityConnections);
      next.set(roomId, peerData);
      return { proximityConnections: next };
    }),
  removeProximityConnection: (roomId) =>
    set((state) => {
      const next = new Map(state.proximityConnections);
      next.delete(roomId);
      // Also remove chat messages for this room
      const nextMsgs = new Map(state.chatMessages);
      // Keep messages for history but could clear: nextMsgs.delete(roomId);
      return { proximityConnections: next, chatMessages: nextMsgs };
    }),

  // Chat state
  activeRoomId: null,
  setActiveRoomId: (roomId) => set({ activeRoomId: roomId }),

  chatMessages: new Map(), // roomId → Message[]
  addChatMessage: (roomId, message) =>
    set((state) => {
      const next = new Map(state.chatMessages);
      const existing = next.get(roomId) || [];
      next.set(roomId, [...existing, message]);
      return { chatMessages: next };
    }),

  // UI state
  phase: "login", // 'login' | 'cosmos'
  setPhase: (phase) => set({ phase }),

  // Notifications
  notifications: [],
  addNotification: (text, type = "info") =>
    set((state) => {
      const id = Date.now();
      const notif = { id, text, type };
      setTimeout(() => {
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) }));
      }, 3500);
      return { notifications: [...state.notifications.slice(-4), notif] };
    }),
}));
