import OnlineSession from "../models/OnlineSession.js";
import { ADMIN_ROLES } from "../constants/roles.js";
import { getRedisClient, isRedisConfigured } from "../config/redis.js";
import { roomManager } from "./roomManager.js";

const activeUsers = new Map();
const REDIS_PRESENCE_PREFIX = "medicore:presence:sockets:";
const REDIS_ONLINE_SET = "medicore:presence:online_users";

const serializePresence = (userId, status = "online", countOverride = null) => ({
  userId: userId.toString(),
  status,
  activeConnections: countOverride ?? (activeUsers.get(userId.toString())?.size || 0),
  lastActiveAt: new Date(),
});

export const presenceManager = {
  async reconcileOnBoot() {
    const result = await OnlineSession.updateMany(
      { status: "online" },
      { status: "offline", disconnectedAt: new Date() },
    );
    return result.modifiedCount ?? result.nModified ?? 0;
  },

  async markOnline(io, socket) {
    const userId = socket.user._id.toString();
    const sessions = activeUsers.get(userId) || new Set();
    sessions.add(socket.id);
    activeUsers.set(userId, sessions);

    let totalConnections = sessions.size;
    if (isRedisConfigured()) {
      try {
        const client = await getRedisClient();
        await client.sadd(`${REDIS_PRESENCE_PREFIX}${userId}`, socket.id);
        await client.expire(`${REDIS_PRESENCE_PREFIX}${userId}`, 3600);
        await client.sadd(REDIS_ONLINE_SET, userId);
        totalConnections = await client.scard(`${REDIS_PRESENCE_PREFIX}${userId}`);
      } catch {
        // Fallback to local count
      }
    }

    await OnlineSession.findOneAndUpdate(
      { socketId: socket.id },
      {
        socketId: socket.id,
        userId: socket.user._id,
        role: socket.user.role,
        status: "online",
        connectedAt: new Date(),
        lastActiveAt: new Date(),
        ipAddress: socket.session.ipAddress,
        userAgent: socket.session.userAgent,
      },
      { upsert: true, returnDocument: "after" },
    );

    const payload = serializePresence(userId, "online", totalConnections);
    io.to(roomManager.roleRoom("admin")).emit("presence:update", payload);
    return payload;
  },

  async markOffline(io, socket) {
    const userId = socket.user?._id?.toString();
    if (!userId) return;

    const sessions = activeUsers.get(userId);
    if (sessions) {
      sessions.delete(socket.id);
      if (!sessions.size) activeUsers.delete(userId);
    }

    let remainingAcrossCluster = activeUsers.get(userId)?.size || 0;
    if (isRedisConfigured()) {
      try {
        const client = await getRedisClient();
        await client.srem(`${REDIS_PRESENCE_PREFIX}${userId}`, socket.id);
        remainingAcrossCluster = await client.scard(`${REDIS_PRESENCE_PREFIX}${userId}`);
        if (remainingAcrossCluster === 0) {
          await client.srem(REDIS_ONLINE_SET, userId);
        }
      } catch {
        // Fallback to local state
      }
    }

    await OnlineSession.findOneAndUpdate(
      { socketId: socket.id },
      { status: "offline", disconnectedAt: new Date(), lastActiveAt: new Date() },
    );

    if (remainingAcrossCluster === 0) {
      socket.to(roomManager.roleRoom("admin")).emit("presence:update", serializePresence(userId, "offline", 0));
    }
  },

  async heartbeat(socket) {
    const userId = socket.user?._id?.toString();
    if (userId && isRedisConfigured()) {
      try {
        const client = await getRedisClient();
        await client.expire(`${REDIS_PRESENCE_PREFIX}${userId}`, 3600);
      } catch {
        // ignore
      }
    }
    await OnlineSession.findOneAndUpdate({ socketId: socket.id }, { lastActiveAt: new Date() });
  },

  isOnline(userId) {
    return activeUsers.has(userId.toString());
  },

  async isOnlineAsync(userId) {
    if (isRedisConfigured()) {
      try {
        const client = await getRedisClient();
        const count = await client.scard(`${REDIS_PRESENCE_PREFIX}${userId}`);
        return count > 0;
      } catch {
        // fallback
      }
    }
    return this.isOnline(userId);
  },

  snapshot() {
    return [...activeUsers.keys()].map((userId) => serializePresence(userId));
  },

  async snapshotAsync() {
    if (isRedisConfigured()) {
      try {
        const client = await getRedisClient();
        const ids = await client.smembers(REDIS_ONLINE_SET);
        return Promise.all(
          ids.map(async (uid) => {
            const count = await client.scard(`${REDIS_PRESENCE_PREFIX}${uid}`);
            return count > 0 ? serializePresence(uid, "online", count) : null;
          }),
        ).then((rows) => rows.filter(Boolean));
      } catch {
        // fallback
      }
    }
    return this.snapshot();
  },

  snapshotFor(user) {
    return ADMIN_ROLES.includes(user?.role) ? this.snapshot() : [];
  },

  async snapshotForAsync(user) {
    return ADMIN_ROLES.includes(user?.role) ? this.snapshotAsync() : [];
  },
};
