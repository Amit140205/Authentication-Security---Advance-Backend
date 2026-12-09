import { env } from "../../config/env.config.js";
import { logger } from "../../config/logger.config.js";
import { redis } from "../../lib/redis.js";
import { AppError } from "../../utils/errors/AppError.js";
import { CloudflareTurnstileVerificationResponse } from "../services.type.js";
import { loginLockoutService } from "./login-lockout.service.js";

class CaptchaService {
    async verifyCloudflareTurnstileToken(token: string, ipAddress?: string): Promise<void> {
        if (!token) {
            throw new AppError(400, "Captcha token is required");
        }

        try {
            // new URLSearchParams() => is a built-in JavaScript API
            // used to easily read, create, and modify URL query strings

            const formData = new URLSearchParams();

            formData.append("secret", env.CLOUDFLARE_TURNSTILE_SECRET_KEY);
            formData.append("response", token);

            if (ipAddress) {
                formData.append("remoteip", ipAddress);
            }

            const response = await fetch(
                env.CLOUDFLARE_TURNSTILE_TOKEN_VERIFICATION_URL,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded"
                    },
                    body: formData
                }
            );

            if (!response.ok) {
                throw new AppError(503, "Captcha verification service unavailable");
            }

            const result = await response.json() as CloudflareTurnstileVerificationResponse;

            if (!result.success) {
                logger.error({
                    event: "captcha_verification_failed",
                    errorCodes: result["error-codes"],
                    ipAddress,
                    timestamp: new Date().toISOString()
                });

                throw new AppError(400, "Captcha verification failed");
            }
        } catch (error) {
            if (error instanceof AppError) {
                throw error;
            }

            logger.error({
                event: "captcha_service_error",
                error,
                timeStamp: new Date().toISOString()
            });

            throw new AppError(400, "Captcha verification failed");
        }
    }

    async requireCaptcha(
        email: string,
        ipAddress: string
    ): Promise<boolean> {
        const pairFailureKey = loginLockoutService.getPairFailureKey(email, ipAddress);
        const emailFailureKey = loginLockoutService.getEmailFailureKey(email);
        const ipFailureKey = loginLockoutService.getIpFailureKey(ipAddress);

        const [
            pairAttempts,
            emailAttempts,
            ipAttempts
        ] = await Promise.all([
            redis.get(pairFailureKey),
            redis.get(emailFailureKey),
            redis.get(ipFailureKey)
        ]);

        return Number(pairAttempts || 0) >= 3 || Number(emailAttempts || 0) >= 3 || Number(ipAttempts || 0) >= 3;
    }
}

export const captchaService = new CaptchaService();