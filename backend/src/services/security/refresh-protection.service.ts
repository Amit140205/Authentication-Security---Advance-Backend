import { logger } from "../../config/logger.config.js";
import { redis } from "../../lib/redis.js";
import { AppError } from "../../utils/errors/AppError.js";

export class RefreshProtectionService {
    private readonly REFRESH_LOCK_PREFIX = "refresh_lock";
    private readonly LOCK_TTL_SECONDS = 15; // 15 secs

    async acquireRefreshLock(sessionId: string) {
        const lockKey = `${this.REFRESH_LOCK_PREFIX}:${sessionId}`;

        const result = await redis.set(
            lockKey,
            "locked",
            "EX",
            this.LOCK_TTL_SECONDS,
            "NX" // Set the key only if it doesn't already exist
        );

        if (!result) {
            throw new AppError(409, "Refresh request already in progress");
        }
    }

    async releaseRefreshLock(sessionId: string) {
        const lockKey = `${this.REFRESH_LOCK_PREFIX}:${sessionId}`;

        await redis.del(lockKey);
    }

    validateSession(userId: string, session: {
        isRevoked: boolean;
        expiredAt: Date;
        userId: string;
    }) {
        if (session.isRevoked) {
            throw new AppError(401, "Session has been revoked");
        }

        if (session.expiredAt <= new Date()) {
            throw new AppError(401, "Session has expired");
        }

        if (session.userId !== userId) {
            throw new AppError(401, "Invalid session");
        }
    }

    logRefreshReuse(data: { userId: string, sessionId: string; }) {
        logger.warn({
            event: "refresh_token_reuse",
            userId: data.userId,
            sessionId: data.sessionId,
            timestamp: new Date().toISOString()
        });
    }

    logSuspiciousRefresh(data: {
        userId: string;
        sessionId: string;
        previousUserAgent?: string;
        currentUserAgent?: string;
    }) {
        logger.warn({
            event: "suspicious_refresh",
            userId: data.userId,
            sessionId: data.sessionId,
            previousUserAgent: data.previousUserAgent,
            currentUserAgent: data.currentUserAgent,
            timestamp: new Date().toISOString()
        });
    }
}

export const refreshProtectionService = new RefreshProtectionService();