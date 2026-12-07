import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import { env } from "./config/env.config.js";
import cookieParser from "cookie-parser";
import { globalErrorHandler } from "./utils/middlewares/error.middleware.js";
import { AppError } from "./utils/errors/AppError.js";
import { requestLogger } from "./utils/middlewares/request.logger.middleware.js";
import { globalRateLimiter } from "./utils/middlewares/rate-limit/global-rate-limit.middleware.js";

export const app = express();

// app.set("trust proxy", 1); // only in production if we are using nginx, AWS etc as proxy server
// otherwise express might identify the proxies IP address instead of actual client's IP address

app.use(helmet());

// global rate-limit (IP address based fixed window rate-limiting)
app.use(globalRateLimiter);

// request logger
app.use(requestLogger);

// cors
app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true
}));

// limited payload
app.use(express.json({ limit: "10kb" }));

app.use(express.urlencoded({ extended: true }));

// for cookies
app.use(cookieParser());

// health check
app.get("/health", (_req, res: Response) => {
    return res.status(200).json({
        success: true,
        uptime: process.uptime(),
        timestamp: new Date(Date.now()),
        message: "Server is healthy"
    });
});

import authRouter from "./modules/auth/auth.route.js";
import adminRouter from "./modules/admin/admin.route.js";
import oAuthRouter from "./modules/auth/oAuth/oAuth.route.js";


app.use("/api/v1/auth", authRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/oAuth", oAuthRouter);

app.use((req: Request, _res: Response, next: NextFunction) => {
    next(new AppError(404, `Cannot find ${req.originalUrl} on this server`));
});

app.use(globalErrorHandler);