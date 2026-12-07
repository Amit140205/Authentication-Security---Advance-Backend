import { createRateLimiter } from "./template/rate-limit.template.js";

// IP address based fixed window rate limiting

export const loginRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    prefix: "login",
    message: "Login Rate Limit Message: Too many requests. Please try again later"
})