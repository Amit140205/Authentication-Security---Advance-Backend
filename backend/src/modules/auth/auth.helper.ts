import { generateSessionId, hashRefreshToken, signAccessToken, signRefreshToken } from "../../utils/helpers/jwt.helper.js";

export const createAuthSession = (
    userId: string
) => {
    const sessionId = generateSessionId();

    const accessToken = signAccessToken({
        userId,
        sessionId
    });

    const refreshToken = signRefreshToken({
        userId,
        sessionId
    });

    const hashedRefreshToken = hashRefreshToken(refreshToken);

    return {
        sessionId,
        accessToken,
        refreshToken,
        hashedRefreshToken
    };
};