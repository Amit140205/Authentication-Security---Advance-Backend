import { Request, Response } from "express";
import { catchAsync } from "../../../utils/helpers/catchAsync.helper.js";
import { oAuthService } from "./oAuth.container.js";
import { sendResponse } from "../../../utils/helpers/sendResponse.helper.js";
import { clearOAuthStateCookie, OAUTH_STATE_COOKIE_NAME, setCookies, setOAuthStateCookie } from "../../../utils/helpers/cookie.helper.js";
import { env } from "../../../config/env.config.js";

export const getGoogleOAuthUrlController = catchAsync(async (_req: Request, res: Response) => {
    // in this approach, we are directly sending google oAuth url,
    // not managing a state for that particular url, can cause security attacks
    // const result = oAuthService.generateGoogleUrl();

    // sendResponse(res, 200, {
    //     success: true,
    //     message: "Google OAuth url generated successfully",
    //     data: result
    // });

    // better production grade approach
    // state management alongside with google oAuth url generation
    // prevent security threats
    const result = oAuthService.generateGoogleUrl();
    const { url, state } = result;

    setOAuthStateCookie(res, state);

    sendResponse(res, 200, {
        success: true,
        message: "Google OAuth url generated successfully",
        data: {
            url
        }
    });
});

export const googleCallbackController = catchAsync(async (req: Request, res: Response) => {
    // logic
    // here we are receiving "code", "state" from the url
    // for state management, we simply need to check whether this state and the state saved in cookie, same or not
    const code = req.query?.code;
    const state = req.query?.state;

    const cookieState = req.cookies[OAUTH_STATE_COOKIE_NAME];

    oAuthService.validateOAuthState(code as string, state as string, cookieState as string);

    clearOAuthStateCookie(res);

    const result = await oAuthService.handleGoogleCallback(
        code as string,
        req.headers["user-agent"] as string,
        req.ip as string
    );

    setCookies(res, result.refreshToken);

    res.redirect(`${env.FRONTEND_URL}/auth/callback`);
});