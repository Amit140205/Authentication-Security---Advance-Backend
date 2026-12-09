import { Redis } from "ioredis";
import { env } from "../config/env.config.js";
import { logger } from "../config/logger.config.js";

export const redis = new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    lazyConnect: true,
    maxRetriesPerRequest: 3, // Fail fast after 3 failed attempts during disconnects
    commandTimeout: 5000 // Abort if total round-trip query time exceeds 5 secs
});

redis.on("connect", () => {
    logger.info("Redis TCP connection established");
});

redis.on("ready", () => {
    logger.info("Redis is ready")
})

redis.on("error", (error) => {
    logger.error(`Redis error: ${error}`);
});