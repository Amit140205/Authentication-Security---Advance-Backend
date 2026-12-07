import { createRateLimiter } from "./template/rate-limit.template.js";

// IP address based fixed window rate limiting

export const globalRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 100,
    prefix: "global",
    message: "Global Rate Limit Message: Too many requests. Please try again later"
})