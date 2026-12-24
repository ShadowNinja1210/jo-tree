import mongoose from "mongoose";

const DEFAULT_URI = "mongodb://127.0.0.1:27017";

// Next.js reloads modules in development, so keep one connection on globalThis.
const cache = globalThis as typeof globalThis & {
  mongooseConnection?: Promise<typeof mongoose>;
};

export function connectDatabase() {
  cache.mongooseConnection ??= mongoose
    .connect(process.env.MONGODB_URI ?? DEFAULT_URI, {
      dbName: process.env.MONGODB_DB ?? "jotree",
      serverSelectionTimeoutMS: 5000,
    })
    .catch((error: unknown) => {
      cache.mongooseConnection = undefined; // allow a retry on the next call
      throw error;
    });
  return cache.mongooseConnection;
}

export async function isDatabaseUp(): Promise<boolean> {
  try {
    const { connection } = await connectDatabase();
    await connection.db!.admin().ping();
    return true;
  } catch {
    return false;
  }
}
