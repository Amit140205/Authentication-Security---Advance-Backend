import { createRateLimiter } from "./template/rate-limit.template.js";

// IP address based fixed window rate limiting

export const oAuthCallbackRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    prefix: "oAuthCallback",
    message: "OAuth Callback Rate Limit Message: Too many requests. Please try again later"
})