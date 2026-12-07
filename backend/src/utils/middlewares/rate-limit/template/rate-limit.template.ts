import rateLimit from "express-rate-limit";
import { createRedisStore } from "../store/rate-limit.store.js";
import { Request, Response } from "express";

export const createRateLimiter = (data: {
    windowMs: number,
    max: number,
    prefix: string,
    message: string
}) => {
    const { windowMs, max, prefix, message } = data;
    const rateLimiter = rateLimit({
        windowMs,
        max,

        standardHeaders: true,
        legacyHeaders: false,

        store: createRedisStore(prefix),

        handler: (_req: Request, res: Response) => {
            res.status(429).json({
                success: false,
                message
            });
        }
    });

    return rateLimiter;
};