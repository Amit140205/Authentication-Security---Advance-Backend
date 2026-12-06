import { AuthProvider } from "../../../../generated/prisma/index.js";
import { env } from "../../../config/env.config.js";
import { googleClient } from "../../../lib/google.js";
import { AppError } from "../../../utils/errors/AppError.js";
import { generateOAuthState } from "../../../utils/helpers/cookie.helper.js";
import { createAuthSession } from "../auth.helper.js";
import { IAuthRepository } from "../auth.interface.js";
import { UserResponseType } from "../auth.type.js";
import { IOAuthRepository } from "./oAuth.interface.js";
import { GoogleProfileDTO } from "./oAuth.type.js";

export class OAuthService {
    constructor(
        private oAuthRepo: IOAuthRepository,
        private authRepo: IAuthRepository
    ) { }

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

    async exchangeCodeForGoogleUserProfile(code: string): Promise<GoogleProfileDTO> {
        const { tokens } = await googleClient.getToken(code);

        if (!tokens.id_token) {
            throw new AppError(401, "Google does not return Id token");
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (!payload) {
            throw new AppError(401, "Failed to retrieve google profile");
        }

        if (!payload.sub) {
            throw new AppError(401, "Google account identifier missing");
        }

        if (!payload.email) {
            throw new AppError(401, "Google email missing");
        }

        return {
            providerAccountId: payload.sub,
            email: payload.email,
            emailVerified: payload.email_verified || false,
            name: payload.name,
            picture: payload.picture
        };
    }

    async findOrCreateGoogleUser(googleUserProfile: GoogleProfileDTO): Promise<UserResponseType> {
        // auth account already exists
        const existingAuthAccount = await this.oAuthRepo.findOAuthAccount(AuthProvider.GOOGLE, googleUserProfile.providerAccountId);

        if (existingAuthAccount) {
            return existingAuthAccount.user;
        }

        // user exists, but auth account not linked
        const existingUser = await this.authRepo.findUserByEmail(googleUserProfile.email);

        if (existingUser) {
            if (!googleUserProfile.emailVerified) {
                throw new AppError(401, "Google email is not verified");
            }

            const updatedUser = await this.oAuthRepo.linkAuthAccount({
                userId: existingUser.id,
                provider: AuthProvider.GOOGLE,
                providerAccountId: googleUserProfile.providerAccountId,
                isEmailVerified: googleUserProfile.emailVerified
            });

            return updatedUser;
        }

        // fresh account using google oAuth
        const user = await this.oAuthRepo.createUserAndAuthAccount({
            email: googleUserProfile.email,
            isEmailVerified: googleUserProfile.emailVerified,
            provider: AuthProvider.GOOGLE,
            providerAccountId: googleUserProfile.providerAccountId
        });

        return user;
    }

    async handleGoogleCallback(code: string, userAgent: string, ipAddress: string) {
        const googleUserProfile = await this.exchangeCodeForGoogleUserProfile(code);

        const user = await this.findOrCreateGoogleUser(googleUserProfile);

        const { sessionId, accessToken, refreshToken, hashedRefreshToken } = createAuthSession(user.id);

        await this.authRepo.createSession({
            id: sessionId,
            userId: user.id,
            refreshTokenHash: hashedRefreshToken,
            userAgent,
            ipAddress,
            expiredAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });

        return {
            user,
            accessToken,
            refreshToken
        };
    }
}