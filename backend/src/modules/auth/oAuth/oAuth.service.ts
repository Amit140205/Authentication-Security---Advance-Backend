import { googleClient } from "../../../lib/google.js";
import { AppError } from "../../../utils/errors/AppError.js";
import { generateOAuthState } from "./oAuth.helper.js";
import { IOAuthRepository } from "./oAuth.interface.js";

export class OAuthService {
    constructor(private oAuthRepo: IOAuthRepository) { }

    generateGoogleUrl(): { url: string; state: string; } {

        // state management
        const state = generateOAuthState();

        const url = googleClient.generateAuthUrl({
            access_type: "offline", // allows google to issue refresh token (not required for the current setup)
            prompt: "consent", // allows google to issue refresh token consistently,
            state,
            scope: [
                "openid", // gives google's unique userId - can be used as a providerAccountId
                "email",
                "profile"
            ]
        });

        return {
            url,
            state
        };
    }

    validateOAuthState(code: string, state: string, cookieState: string): void {
        if (!code) {
            throw new AppError(400, "Authorization code is missing");
        }

        if (!state) {
            throw new AppError(400, "OAuth state is missing");
        }

        if (!cookieState || state !== cookieState) {
            throw new AppError(400, "Invalid oAuth state");
        }
    }

    async handleGoogleCallback(code: string) {
        return code;
    }
}