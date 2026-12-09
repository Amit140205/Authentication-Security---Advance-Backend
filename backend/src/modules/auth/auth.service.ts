// import { logger } from "../../config/logger.config.js";
import { Permissions, Roles } from "../../../generated/prisma/index.js";
import { loginLockoutService } from "../../services/security/login-lockout.service.js";
import { refreshProtectionService } from "../../services/security/refresh-protection.service.js";
import { AppError } from "../../utils/errors/AppError.js";
import { hashRefreshToken, signAccessToken, signRefreshToken, verifyRefreshToken } from "../../utils/helpers/jwt.helper.js";
import { comparePassword, hashPassword } from "../../utils/helpers/password.helper.js";
import { JWTPayload } from "../../utils/types/types.js";
import { createAuthSession } from "./auth.helper.js";
import { IAuthRepository } from "./auth.interface.js";
import { toUserResponse } from "./auth.mapper.js";
import { LoginUserDTO, RegisterUserDTO } from "./auth.schema.js";
import { UserResponseType } from "./auth.type.js";

export class AuthService {
    constructor(private authRepo: IAuthRepository) { }

    async registerUser(data: RegisterUserDTO, userAgent: string, ipAddress: string): Promise<{
        user: UserResponseType;
        accessToken: string;
        refreshToken: string;
    }> {
        const { email, password, confirmPassword } = data;
        const existingUser = await this.authRepo.findUserByEmail(email);

        if (existingUser) {
            throw new AppError(400, "User with this email already exists!");
        }

        if (password !== confirmPassword) {
            throw new AppError(400, "Confirm password must match the password above")
        }

        const hashedPassword = await hashPassword(password);

        const newUser = await this.authRepo.createUser({ email, passwordHash: hashedPassword });

        const { sessionId, accessToken, refreshToken, hashedRefreshToken } = createAuthSession(newUser.id);

        await this.authRepo.createSession({
            id: sessionId,
            userId: newUser.id,
            refreshTokenHash: hashedRefreshToken,
            userAgent,
            ipAddress,
            expiredAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });

        return {
            user: newUser,
            accessToken,
            refreshToken
        };
    }

    // Login flow

    //     Receive credentials
    //       |
    // Check whether login is locked
    //       |
    //    Locked?
    //    /    \
    //  Yes     No
    //   |       |
    // 429    Find user
    //           |
    //      Verify password
    //           |
    //      Record failure
    //           |
    //      Successful login

    async loginUser(data: LoginUserDTO, userAgent: string, ipAddress: string): Promise<{
        user: UserResponseType;
        accessToken: string;
        refreshToken: string;
    }> {

        // Progressive Login lockout
        // prevent brute force attacks

        const { email, password } = data;

        // // check lock
        const lockStatus = await loginLockoutService.checkLock(email, ipAddress);

        if (lockStatus.locked) {
            throw new AppError(429, `Too many login attempts. Try again after ${lockStatus.ttl} seconds`);
        }

        const existingUser = await this.authRepo.findUserByEmail(email);

        if (!existingUser || !existingUser.passwordHash) {
            // tracking failure attempts
            await loginLockoutService.recordFailure(email, ipAddress);

            throw new AppError(401, "Invalid credentials");
        }

        const isPasswordCorrect = await comparePassword(password, existingUser.passwordHash);

        if (!isPasswordCorrect) {
            // tracking failure attempts
            await loginLockoutService.recordFailure(email, ipAddress);

            throw new AppError(401, "Invalid credentials");
        }

        // if everything goes fine
        // remove the lock (means clearning the redis cache)
        await loginLockoutService.clearPairFailures(email, ipAddress);

        const { sessionId, accessToken, refreshToken, hashedRefreshToken } = createAuthSession(existingUser.id);

        await this.authRepo.createSession({
            id: sessionId,
            userId: existingUser.id,
            refreshTokenHash: hashedRefreshToken,
            userAgent,
            ipAddress,
            expiredAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });

        return {
            user: toUserResponse(existingUser),
            accessToken,
            refreshToken
        };
    }

    async getLoggedInUser(user: {
        userId: string;
        sessionId: string;
    }): Promise<{
        user: UserResponseType;
    }> {
        const { userId } = user;

        const loggedInUser = await this.authRepo.findUserByUserId(userId);

        if (!loggedInUser) {
            throw new AppError(404, "User not found");
        }

        return {
            user: loggedInUser
        };
    }

    // Refresh Token Abuse protection
    // handle concurrent requests (prevent race condition)

    async refreshSession(refreshToken: string, userAgent: string, ipAddress: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }> {
        if (!refreshToken) {
            throw new AppError(401, "Refresh token missing");
        }

        let decoded: JWTPayload;

        try {
            decoded = verifyRefreshToken(refreshToken);
        } catch (error) {
            throw new AppError(401, "Invalid or expired token");
        }

        const { userId, sessionId } = decoded;

        // acquire lock
        await refreshProtectionService.acquireRefreshLock(sessionId);

        try {
            const session = await this.authRepo.findSessionBySessionId(sessionId);
    
            if (!session) {
                throw new AppError(401, "Session not found");
            }
    
            // validate the session
            refreshProtectionService.validateSession(userId, {
                isRevoked: session.isRevoked,
                expiredAt: session.expiredAt,
                userId: session.userId
            });
    
            // logging - suspicious refresh based on userAgent
            if (userAgent && session.userAgent && session.userAgent !== userAgent) {
                refreshProtectionService.logSuspiciousRefresh({
                    userId,
                    sessionId,
                    previousUserAgent: session.userAgent,
                    currentUserAgent: userAgent
                });
            }
    
            const hashedRefreshToken = hashRefreshToken(refreshToken);
    
            const isHashedRefreshTokenValid = hashedRefreshToken === session.refreshTokenHash;
    
            // refresh token reuse detected
            if (!isHashedRefreshTokenValid) {
                await this.authRepo.revokeAllUserSession(userId);
    
                // logging - refresh token is reused
                refreshProtectionService.logRefreshReuse({ userId, sessionId });
    
                throw new AppError(401, "Refresh token reuse detected");
            }
    
            const newAccessToken = signAccessToken({
                userId,
                sessionId
            });
    
            const newRefreshToken = signRefreshToken({
                userId,
                sessionId
            });
    
            const hashedNewRefreshToken = hashRefreshToken(newRefreshToken);
    
            const isRotated = await this.authRepo.updateSession(sessionId, hashedRefreshToken, userId, {
                refreshTokenHash: hashedNewRefreshToken,
                userAgent,
                ipAddress,
                expiredAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            });
    
            // atomicity
            // If update failed, another request may have already rotated this refresh token
            if (!isRotated) {
                throw new AppError(401, "Refresh token already used or invalid");
            }
    
            return {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken
            };
        } finally {
            // release lock
            await refreshProtectionService.releaseRefreshLock(sessionId);
        }
    }

    async logout(refreshToken: string): Promise<boolean> {
        if (!refreshToken) {
            throw new AppError(401, "Refresh token missing");
        }

        let decoded: JWTPayload;

        try {
            decoded = verifyRefreshToken(refreshToken);
        } catch (error) {
            throw new AppError(401, "Invalid or expired token");
        }

        const { userId, sessionId } = decoded;

        return await this.authRepo.revokeSession(userId, sessionId);
    }

    async logoutAll(userId: string): Promise<boolean> {
        return await this.authRepo.revokeAllUserSession(userId);
    }

    // RBAC
    async getUserRolesAndPermissions(userId: string): Promise<{
        user: {
            id: string;
            email: string;
        };
        roles: Roles[];
        permissions: Permissions[];
    }> {
        const user = await this.authRepo.getUserRolesAndPermissions(userId);

        if (!user) {
            throw new AppError(404, "User not found");
        }

        // logger.info({user});

        // extract roles
        const roles = user.userRoles.map((userRole) => (
            userRole.role.name
        ));

        // extract permissions
        const permissions = user.userRoles.flatMap((userRole) => (
            userRole.role.rolePermissions.map((rolePermission) => (
                rolePermission.permission.name
            ))
        ));

        const uniquePermissions = [...new Set(permissions)];

        return {
            user: {
                id: user.id,
                email: user.email
            },
            roles,
            permissions: uniquePermissions
        };
    }
}