import express from "express";
import { getGoogleOAuthUrlController, googleCallbackController } from "./oAuth.controller.js";

const router = express.Router();

router.route("/google").get(
    getGoogleOAuthUrlController
);

router.route("/google/callback").get(
    googleCallbackController
);

export default router;