import express from "express";
import {
    getUserRolesAndPermissions,
    loggedInUserController,
    loginUserController,
    logoutAllController,
    logoutController, 
    refreshSessionController, 
    registerUserController
} from "./auth.controller.js";
import { loginUserSchema, registerUserSchema } from "./auth.schema.js";
import { validate } from "../../utils/middlewares/validate.middleware.js";
import { authenticationMiddleware } from "../../utils/middlewares/authentication.middleware.js";
import { loginRateLimiter } from "../../utils/middlewares/rate-limit/login-rate-limit.middleware.js";
import { registerRateLimiter } from "../../utils/middlewares/rate-limit/register-rate-limit.middleware.js";
import { refreshTokenRateLimiter } from "../../utils/middlewares/rate-limit/refreshToken-rate-limit.middleware.js";

const router = express.Router();

router.route("/register").post(registerRateLimiter, validate(registerUserSchema), registerUserController);

router.route("/login").post(loginRateLimiter, validate(loginUserSchema), loginUserController);

router.route("/me").get(authenticationMiddleware, loggedInUserController);

router.route("/refresh-token").post(refreshTokenRateLimiter, refreshSessionController);

router.route("/logout").post(logoutController);

router.route("/logout-all-devices").post(authenticationMiddleware, logoutAllController);

// RBAC
router.route("/me/roles-permissions").get(authenticationMiddleware, getUserRolesAndPermissions);

export default router;