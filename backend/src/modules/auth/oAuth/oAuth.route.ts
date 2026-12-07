import express from "express";
import { getGoogleOAuthUrlController, googleCallbackController } from "./oAuth.controller.js";
import { oAuthStateRateLimiter } from "../../../utils/middlewares/rate-limit/oAuth-state-rate-limit.middleware.js";
import { oAuthCallbackRateLimiter } from "../../../utils/middlewares/rate-limit/oAuth-callback-rate-limit.middleware.js";

const router = express.Router();

router.route("/google").get(
    oAuthStateRateLimiter,
    getGoogleOAuthUrlController
);

router.route("/google/callback").get(
    oAuthCallbackRateLimiter,
    googleCallbackController
);

export default router;