import { Response } from "express";
import { env } from "../../config/env.config.js";
import crypto from "crypto";

export const setCookies = (res: Response, refreshToken: string) => {
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true, // Blocks frontend JavaScript from reading the cookie to prevent XSS theft. (document.cookie)
        secure: env.NODE_ENVIRONMENT === "production", //Sends the cookie only over encrypted HTTPS in production
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/v1/auth/refresh-token"
        
        //With path: '/api/v1/auth/refresh', the browser 
        // will strictly attach the refreshToken cookie only 
        // to requests hitting that exact endpoint
        
        // link: https://chatgpt.com/c/6b067d9d-2ba8-83e8-9fa6-8d017e8b741c
    });
};

export const clearCookie = (res: Response) => {
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: env.NODE_ENVIRONMENT === "production",
        sameSite: "lax"
    })
};

// oAuth state management

export const OAUTH_STATE_COOKIE_NAME = "oAuth_state";

export const generateOAuthState = () => {
    return crypto.randomBytes(32).toString("hex");
};

export const setOAuthStateCookie = (
    res: Response,
    state: string
) => {
    res.cookie(
        OAUTH_STATE_COOKIE_NAME,
        state,
        {
            httpOnly: true,
            secure: env.NODE_ENVIRONMENT === "production",
            sameSite: "lax",
            maxAge: 10 * 60 * 1000, // 10 mins
            path: "/api/v1/oAuth/google/callback"
        }
    );
};

export const clearOAuthStateCookie = (
    res: Response
) => {
    res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
        httpOnly: true,
        secure: env.NODE_ENVIRONMENT === "production",
        sameSite: "lax"
    });
};