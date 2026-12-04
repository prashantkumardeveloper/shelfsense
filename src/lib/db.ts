import mongoose from "mongoose";
import { getEnv } from "@/lib/env";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  memoryServer: unknown;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = global.__mongooseCache ?? {
  conn: null,
  promise: null,
  memoryServer: null,
};

global.__mongooseCache = cache;

async function resolveConnectionUri(): Promise<string> {
  const env = getEnv();

  if (env.MONGODB_URI && env.MONGODB_URI.trim().length > 0) {
    return env.MONGODB_URI;
  }

  if (env.DEV_IN_MEMORY_DB && env.NODE_ENV !== "production") {
    if (!cache.memoryServer) {
      // Dynamic import so production bundles never depend on dev-only memory server
      const { MongoMemoryServer } = await import("mongodb-memory-server");
      const server = await MongoMemoryServer.create({
        instance: { dbName: "shelfsense_dev" },
      });
      cache.memoryServer = server;
    }
    const server = cache.memoryServer as { getUri: () => string };
    return server.getUri();
  }

  throw new Error(
    "Database connection string missing. Set MONGODB_URI in your environment variables."
  );
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!cache.promise) {
    const uri = await resolveConnectionUri();
    cache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((m) => m);
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }

  return cache.conn;
}

export async function disconnectDB(): Promise<void> {
  if (cache.conn) {
    await mongoose.disconnect();
    cache.conn = null;
    cache.promise = null;
  }
  if (cache.memoryServer) {
    const server = cache.memoryServer as { stop: () => Promise<void> };
    await server.stop();
    cache.memoryServer = null;
  }
}

/**
 * Runs a callback inside a MongoDB transaction if the connected server supports
 * sessions/transactions (e.g., MongoDB Atlas replica sets), and falls back to
 * sequential execution on standalone instances where multi-document transactions
 * are unsupported.
 */
export async function withOptionalTransaction<T>(
  fn: (session: mongoose.ClientSession | null) => Promise<T>
): Promise<T> {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let result: T | undefined;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result as T;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes("Transaction numbers are only allowed on a replica set") ||
      msg.includes("does not support transactions")
    ) {
      return await fn(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
