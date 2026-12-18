import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { env } from "../config/env.js";
import { getRedisPubSubPair, isRedisConfigured } from "../config/redis.js";
import { logger } from "../utils/logger.js";
import { registerEventHandlers } from "./eventHandlers.js";
import { presenceManager } from "./presenceManager.js";
import { roomManager } from "./roomManager.js";
import { socketAuth } from "./socketAuth.js";
import { wrapAsyncConnectionHandler, wrapAsyncSocketHandler } from "./asyncSocketHandler.js";

let io;

export const initSocketServer = async (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins.length === 1 ? env.corsOrigins[0] : [...env.corsOrigins],
      credentials: true,
    },
    transports: ["websocket", "polling"],
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  if (isRedisConfigured()) {
    try {
      const pair = await getRedisPubSubPair();
      if (pair) {
        io.adapter(createAdapter(pair.pubClient, pair.subClient));
        logger.info("Socket.IO Redis adapter enabled");
      }
    } catch (error) {
      logger.error("Failed to attach Socket.IO Redis adapter; continuing single-instance", {
        message: error?.message,
      });
    }
  }

  io.use(socketAuth);

  io.engine.on("connection_error", (err) => {
    logger.warn("Socket.IO transport-level connection error", {
      code: err.code,
      message: err.message,
      context: err.context,
    });
  });

  io.on("connection", wrapAsyncConnectionHandler(async (socket) => {
    const rooms = await roomManager.defaultRoomsForUser(socket.user);
    await Promise.all(rooms.map((room) => socket.join(room)));
    await presenceManager.markOnline(io, socket);

    socket.emit("socket:ready", {
      userId: socket.user._id,
      role: socket.user.role,
      rooms,
      onlineUsers: isRedisConfigured()
        ? await presenceManager.snapshotForAsync(socket.user)
        : presenceManager.snapshotFor(socket.user),
    });

    registerEventHandlers(io, socket);

    socket.on("disconnect", wrapAsyncSocketHandler(socket, "disconnect", async (reason) => {
      await presenceManager.markOffline(io, socket);
      logger.info("Socket disconnected", { socketId: socket.id, reason });
    }));

    logger.info("Socket connected", {
      socketId: socket.id,
      userId: socket.user._id.toString(),
      role: socket.user.role,
    });
  }));

  logger.info("Socket.IO server initialized");
  return io;
};

export const getIO = () => io;

export const disconnectUserSockets = (userId, reason) => {
  if (!io || !userId) return;
  const room = roomManager.userRoom(userId);
  io.in(room).emit("auth:invalidated", { reason });
  io.in(room).disconnectSockets(true);
};
