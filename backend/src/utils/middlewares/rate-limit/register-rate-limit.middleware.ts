import { createRateLimiter } from "./template/rate-limit.template.js";

// IP address based fixed window rate limiting

export const registerRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    prefix: "register",
    message: "Register Rate Limit Message: Too many requests. Please try again later"
});