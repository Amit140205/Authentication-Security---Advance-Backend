import { Redis } from "ioredis";
import { env } from "../config/env.config.js";
import { logger } from "../config/logger.config.js";

export const redis = new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    maxRetriesPerRequest: 3, // Fail fast after 3 failed attempts during disconnects
    commandTimeout: 2000 // Abort if total round-trip query time exceeds 2s
});

redis.on("connect", () => {
    logger.info("Redis connected successfully");
});

redis.on("error", (error) => {
    logger.error(`Redis error: ${error}`);
});