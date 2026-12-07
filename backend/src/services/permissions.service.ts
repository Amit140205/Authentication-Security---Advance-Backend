import { logger } from "../config/logger.config.js";
import prisma from "../lib/prisma.js";
import { redis } from "../lib/redis.js";

class PermissionsService {
    private readonly CACHE_TTL = 60 * 60; // 1 hour (3600 secs)

    private getCacheKey(userId: string): string {
        return `permissions:${userId}`;
    }

    async getUserPermissions(userId: string): Promise<string[]> {
        const cacheKey = this.getCacheKey(userId);

        const cachedPermissions = await redis.get(cacheKey);

        if (cachedPermissions) {
            logger.info("CACHE HIT");
            return JSON.parse(cachedPermissions);
        }

        logger.info("CACHE MISS");

        const user = await prisma.user.findUnique({
            where: {
                id: userId
            },
            select: {
                id: true,
                userRoles: {
                    where: {
                        role: {
                            isDeleted: false
                        }
                    },
                    select: {
                        role: {
                            select: {
                                id: true,
                                rolePermissions: {
                                    select: {
                                        permission: {
                                            select: {
                                                id: true,
                                                name: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        if (!user) {
            return [];
        }

        const permissions = user.userRoles.flatMap((userRole) => (
            userRole.role.rolePermissions.map((rolePermission) => rolePermission.permission.name)
        ));

        const uniquePermissions = [...new Set(permissions)];

        await redis.set(
            cacheKey,
            JSON.stringify(uniquePermissions),
            "EX", // expire
            this.CACHE_TTL
        );

        return uniquePermissions;
    }

    // assigning user to a role or revoking user from a role
    // cause stale cache problem
    // so invalidation is necessary
    async invalidateUserPermissions(userId: string): Promise<void> {
        await redis.del(this.getCacheKey(userId));
    }

    // updating role permissions or deleting role also cause 
    // stale cache problem
    async invalidateRoleUsers(roleId: string): Promise<void> {
        const users = await prisma.userRole.findMany({
            where: {
                roleId: roleId
            },
            select: {
                userId: true
            }
        });

        if (users.length === 0) {
            return;
        }

        const cacheKeys = users.map((user) => this.getCacheKey(user.userId));

        await redis.del(...cacheKeys);
    }
}

export const permissionsService = new PermissionsService();