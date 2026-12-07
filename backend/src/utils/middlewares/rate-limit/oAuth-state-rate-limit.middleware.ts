import { createRateLimiter } from "./template/rate-limit.template.js";

// IP address based fixed window rate limiting

export const oAuthStateRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    prefix: "oAuthState",
    message: "OAuth State Rate Limit Message: Too many requests. Please try again later"
})