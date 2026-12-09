import { Request, Response } from "express";
import { authService } from "./auth.container.js";
import { sendResponse } from "../../utils/helpers/sendResponse.helper.js";
import { catchAsync } from "../../utils/helpers/catchAsync.helper.js";
import { clearCookie, setCookies } from "../../utils/helpers/cookie.helper.js";
import { JWTPayload } from "../../utils/types/types.js";
import { captchaService } from "../../services/security/captcha.service.js";
import { LoginUserDTO, RegisterUserDTO } from "./auth.schema.js";
import { AppError } from "../../utils/errors/AppError.js";

export const registerUserController = catchAsync(async (req: Request, res: Response) => {
    const data = req.body as RegisterUserDTO;
    // captcha verification
    await captchaService.verifyCloudflareTurnstileToken(data.captchaToken, req.ip as string);

    const result = await authService.registerUser(req.body, req.headers["user-agent"] as string, req.ip as string);

    setCookies(res, result.refreshToken);

    sendResponse(res, 201, {
        success: true,
        message: "User registered successfully",
        data: {
            user: result.user,
            accessToken: result.accessToken
        }
    });
});

export const loginUserController = catchAsync(async (req: Request, res: Response) => {
    // for login, we are not directly putting captcha for every requests
    // after 3-4 failed attempts, we can enforce that

    // this is because, we already have
    // - login rate limiter
    // - progressive login lockouts
    // - account enumeration protection

    const data = req.body as LoginUserDTO;
    // check captcha required or not
    const isCaptchaRequired = await captchaService.requireCaptcha(data.email, req.ip as string);

    if (isCaptchaRequired && !data.captchaToken) {
        throw new AppError(403, "Captcha required");
    }

    if (isCaptchaRequired) {
        await captchaService.verifyCloudflareTurnstileToken(
            data.captchaToken as string || "",
            req.ip as string
        );
    }

    const result = await authService.loginUser(req.body, req.headers["user-agent"] as string, req.ip as string);

    setCookies(res, result.refreshToken);

    sendResponse(res, 200, {
        success: true,
        message: "User login successfully",
        data: {
            user: result.user,
            accessToken: result.accessToken
        }
    });
});

export const loggedInUserController = catchAsync(async (req: Request, res: Response) => {
    const { user } = req;

    const result = await authService.getLoggedInUser(user as JWTPayload);

    sendResponse(res, 200, {
        success: true,
        message: "User fetched successfully",
        data: result
    });
});

export const refreshSessionController = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken || req.headers.authorization?.replace("Bearer ", "");

    const result = await authService.refreshSession(refreshToken as string, req.headers["user-agent"] as string, req.ip as string);

    setCookies(res, result.refreshToken);

    sendResponse(res, 200, {
        success: true,
        message: "Refresh token rotated successfully",
        data: {
            accessToken: result.accessToken
        }
    });
});

export const logoutController = catchAsync(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken || req.headers.authorization?.replace("Bearer ", "");

    const result = await authService.logout(refreshToken as string);

    clearCookie(res);

    sendResponse(res, 200, {
        success: true,
        message: result ? "Logged out successfully" : "Already logged out"
    });
});

export const logoutAllController = catchAsync(async (req: Request, res: Response) => {
    const { user } = req;

    const result = await authService.logoutAll(user?.userId as string);

    clearCookie(res);

    sendResponse(res, 200, {
        success: true,
        message: result ? "User logged out of all devices" : "Already logged out"
    });
});

// RBAC
export const getUserRolesAndPermissions = catchAsync(async (req: Request, res: Response) => {
    const { user } = req;

    const result = await authService.getUserRolesAndPermissions(user?.userId as string);

    sendResponse(res, 200, {
        success: true,
        message: "User roles and permissions fetched successfully",
        data: result
    });
});