import { createRateLimiter } from "./template/rate-limit.template.js";

// IP address based fixed window rate limiting

export const refreshTokenRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 2,
    prefix: "refreshToken",
    message: "Refresh Token Rate Limit Message: Too many requests. Please try again later"
})