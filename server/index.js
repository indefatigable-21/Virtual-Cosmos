const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// ── In-memory user state ────────────────────────────────────────────────────
const users = new Map(); // socketId → UserState

const PROXIMITY_RADIUS = 120; // pixels
const CANVAS_WIDTH = 1400;
const CANVAS_HEIGHT = 900;

// Avatar colors palette
const AVATAR_COLORS = [
  "#7C3AED", "#2563EB", "#059669", "#D97706", "#DC2626",
  "#7C3AED", "#0891B2", "#DB2777", "#65A30D", "#EA580C",
  "#4F46E5", "#0D9488", "#B45309", "#9333EA", "#1D4ED8",
];

// ── Helper: Euclidean distance ──────────────────────────────────────────────
function distance(a, b) {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
}

// ── Helper: Compute proximity connections for a user ───────────────────────
function computeConnections(socketId) {
  const user = users.get(socketId);
  if (!user) return [];

  const connections = [];
  users.forEach((other, otherId) => {
    if (otherId === socketId) return;
    const dist = distance(user.position, other.position);
    if (dist < PROXIMITY_RADIUS) {
      connections.push({
        userId: other.userId,
        socketId: otherId,
        username: other.username,
        color: other.color,
        distance: Math.round(dist),
      });
    }
  });
  return connections;
}

// ── Helper: Check and emit proximity events ────────────────────────────────
function updateProximity(movedSocketId) {
  const movedUser = users.get(movedSocketId);
  if (!movedUser) return;

  users.forEach((otherUser, otherId) => {
    if (otherId === movedSocketId) return;

    const dist = distance(movedUser.position, otherUser.position);
    const pairKey = [movedSocketId, otherId].sort().join("_");
    const wasConnected = movedUser.connections.has(otherId);
    const nowConnected = dist < PROXIMITY_RADIUS;

    if (!wasConnected && nowConnected) {
      // New connection formed
      movedUser.connections.add(otherId);
      otherUser.connections.add(movedSocketId);

      const roomId = `room_${pairKey}`;

      io.to(movedSocketId).emit("proximity_connect", {
        userId: otherUser.userId,
        socketId: otherId,
        username: otherUser.username,
        color: otherUser.color,
        roomId,
      });

      io.to(otherId).emit("proximity_connect", {
        userId: movedUser.userId,
        socketId: movedSocketId,
        username: movedUser.username,
        color: movedUser.color,
        roomId,
      });
    } else if (wasConnected && !nowConnected) {
      // Connection broken
      movedUser.connections.delete(otherId);
      otherUser.connections.delete(movedSocketId);

      const roomId = `room_${pairKey}`;

      io.to(movedSocketId).emit("proximity_disconnect", {
        userId: otherUser.userId,
        socketId: otherId,
        roomId,
      });

      io.to(otherId).emit("proximity_disconnect", {
        userId: movedUser.userId,
        socketId: movedSocketId,
        roomId,
      });
    }
  });
}

// ── MongoDB Session Schema (optional persistence) ──────────────────────────
let SessionModel = null;
try {
  const sessionSchema = new mongoose.Schema({
    userId: String,
    username: String,
    color: String,
    lastPosition: { x: Number, y: Number },
    lastSeen: { type: Date, default: Date.now },
  });
  SessionModel = mongoose.model("Session", sessionSchema);
} catch (e) {
  // Model may already exist
  SessionModel = mongoose.model("Session");
}

// ── REST endpoints ──────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.json({ status: "ok", users: users.size }));

app.get("/users", (req, res) => {
  const list = [];
  users.forEach((u) =>
    list.push({ userId: u.userId, username: u.username, position: u.position, color: u.color })
  );
  res.json(list);
});

// ── Socket.IO ───────────────────────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`[+] Socket connected: ${socket.id}`);

  // Join the cosmos
  socket.on("join_cosmos", ({ username }) => {
    const colorIndex = users.size % AVATAR_COLORS.length;
    const userId = uuidv4();
    const position = {
      x: 200 + Math.random() * (CANVAS_WIDTH - 400),
      y: 200 + Math.random() * (CANVAS_HEIGHT - 400),
    };
    const color = AVATAR_COLORS[colorIndex];

    const userState = {
      userId,
      socketId: socket.id,
      username: username || `Voyager_${userId.slice(0, 4)}`,
      position,
      color,
      connections: new Set(),
      joinedAt: Date.now(),
    };

    users.set(socket.id, userState);

    // Send this user their own data + all existing users
    const existingUsers = [];
    users.forEach((u, sid) => {
      if (sid !== socket.id) {
        existingUsers.push({
          userId: u.userId,
          socketId: sid,
          username: u.username,
          position: u.position,
          color: u.color,
        });
      }
    });

    socket.emit("cosmos_joined", {
      userId,
      position,
      color,
      username: userState.username,
      existingUsers,
    });

    // Notify others
    socket.broadcast.emit("user_joined", {
      userId,
      socketId: socket.id,
      username: userState.username,
      position,
      color,
    });

    // Check initial proximity
    updateProximity(socket.id);

    // Persist to MongoDB if connected
    if (mongoose.connection.readyState === 1 && SessionModel) {
      SessionModel.findOneAndUpdate(
        { userId },
        { userId, username: userState.username, color, lastPosition: position, lastSeen: new Date() },
        { upsert: true, new: true }
      ).catch(console.error);
    }

    console.log(`[~] ${userState.username} joined. Total users: ${users.size}`);
  });

  // Position update
  socket.on("move", ({ x, y }) => {
    const user = users.get(socket.id);
    if (!user) return;

    // Clamp to canvas bounds
    user.position.x = Math.max(20, Math.min(CANVAS_WIDTH - 20, x));
    user.position.y = Math.max(20, Math.min(CANVAS_HEIGHT - 20, y));

    // Broadcast position to others
    socket.broadcast.emit("user_moved", {
      socketId: socket.id,
      userId: user.userId,
      position: user.position,
    });

    // Recompute proximity
    updateProximity(socket.id);
  });

  // Chat message (sent to a specific room)
  socket.on("chat_message", ({ roomId, message }) => {
    const user = users.get(socket.id);
    if (!user) return;

    const msgData = {
      id: uuidv4(),
      roomId,
      senderId: user.userId,
      socketId: socket.id,
      senderName: user.username,
      senderColor: user.color,
      message,
      timestamp: Date.now(),
    };

    // Emit to all members of the room (sender + receiver)
    io.emit(`chat_${roomId}`, msgData);
  });

  // Disconnect
  socket.on("disconnect", () => {
    const user = users.get(socket.id);
    if (!user) return;

    // Notify connected peers of disconnection
    user.connections.forEach((peerId) => {
      const peer = users.get(peerId);
      if (peer) {
        peer.connections.delete(socket.id);
        const pairKey = [socket.id, peerId].sort().join("_");
        io.to(peerId).emit("proximity_disconnect", {
          userId: user.userId,
          socketId: socket.id,
          roomId: `room_${pairKey}`,
        });
      }
    });

    users.delete(socket.id);

    io.emit("user_left", {
      userId: user.userId,
      socketId: socket.id,
    });

    console.log(`[-] ${user.username} left. Total users: ${users.size}`);
  });
});

// ── MongoDB connection (optional) ───────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/virtual-cosmos";
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("[DB] MongoDB connected"))
  .catch((e) => console.log("[DB] MongoDB not available, running in memory-only mode:", e.message));

// ── Start server ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`[✓] Virtual Cosmos server running on port ${PORT}`);
});
