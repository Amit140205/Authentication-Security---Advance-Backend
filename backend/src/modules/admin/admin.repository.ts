import { Permissions, Roles, User } from "../../../generated/prisma/index.js";
import prisma from "../../lib/prisma.js";
import { AppError } from "../../utils/errors/AppError.js";
import { ROLE_ASSIGNABLE_PERMISSIONS } from "./admin.constant.js";
import { ensureIsRoleDeletable, ensureIsRoleEditable, getAssignableRoles } from "./admin.helper.js";
import { IAdminRepository } from "./admin.interface.js";
import { AllRolesWithPayloadType, GetAllPermissionsPayloadType, GetPermissionDetailsPayloadType, GetUsersByPermissionPayloadType, NewRoleReturnType, RevokeRoleToUserReturntype, RoleWithPayloadType, UpdatedRolePermissionsPayloadType, UserRoleAssignReturnType, UserWithPermissionsPayloadType } from "./admin.type.js";

export class AdminRepository implements IAdminRepository {
    async getAllUsers(): Promise<User[]> {
        return await prisma.user.findMany({});
    }

    async getAllRoles(): Promise<AllRolesWithPayloadType[]> {
        return await prisma.role.findMany({
            where: {
                isDeleted: false
            },
            select: {
                id: true,
                name: true,
                createdAt: true,

                userRoles: {
                    select: {
                        userId: true
                    }
                },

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
            },
            orderBy: {
                createdAt: "asc"
            }
        });
    }

    async getAllPermissions(): Promise<GetAllPermissionsPayloadType[]> {
        return await prisma.permission.findMany();
    }

    async getRoleByRoleId(roleId: string): Promise<RoleWithPayloadType | null> {
        return await prisma.role.findUnique({
            where: {
                id: roleId,
                isDeleted: false
            },
            select: {
                id: true,
                name: true,
                createdAt: true,

                userRoles: {
                    select: {
                        user: {
                            select: {
                                id: true,
                                email: true,
                                createdAt: true
                            }
                        },
                        assignedAt: true
                    }
                },

                rolePermissions: {
                    select: {
                        permission: {
                            select: {
                                id: true,
                                name: true
                            }
                        },
                        assignedAt: true
                    }
                }
            }
        });
    }

    async getPermissionDetails(permissionId: string): Promise<GetPermissionDetailsPayloadType | null> {
        return await prisma.permission.findUnique({
            where: {
                id: permissionId
            },
            select: {
                id: true,
                name: true,
                rolePermissions: {
                    where: {
                        role: {
                            isDeleted: false
                        }
                    },
                    select: {
                        role: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    }
                }
            }
        });
    }

    async getUsersByPermission(permissionId: string): Promise<GetUsersByPermissionPayloadType | null> {
        return await prisma.permission.findUnique({
            where: {
                id: permissionId
            },
            select: {
                id: true,
                name: true,
                rolePermissions: {
                    where: {
                        role: {
                            isDeleted: false
                        }
                    },
                    select: {
                        role: {
                            select: {
                                userRoles: {
                                    select: {
                                        user: {
                                            select: {
                                                id: true,
                                                email: true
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
    }

    async createRoleWithPermissions(name: Roles, permissions: Permissions[]): Promise<NewRoleReturnType> {
        return await prisma.$transaction(async (tx) => {
            const existingRole = await tx.role.findUnique({
                where: {
                    name,
                    isDeleted: false
                }
            });

            if (existingRole) {
                throw new AppError(400, "Role already exists");
            }

            const allowedPermissions = ROLE_ASSIGNABLE_PERMISSIONS[name];

            if (!allowedPermissions) {
                throw new AppError(400, "Permissions cannot be assigned to this role");
            }

            const invalidPermissions = permissions.filter((permission) => !allowedPermissions.includes(permission));

            if (invalidPermissions.length > 0) {
                throw new AppError(400, `These permissions cannot be assigned to ${name}: ${invalidPermissions.join(", ")}`);
            }

            const permissionRecords = await tx.permission.findMany({
                where: {
                    name: {
                        in: permissions
                    }
                },
                select: {
                    id: true,
                    name: true
                }
            });

            if (permissionRecords.length !== permissions.length) {
                throw new AppError(500, "Some permissions are missing from the database");
            }

            // creating the new role; but if the role with flag isDeleted true exists then
            // instead of creating we can simply update the role with flag isDeleted false
            const newRole = await tx.role.upsert({
                where: {
                    name
                },
                update: {
                    isDeleted: false,
                    deletedAt: null
                },
                create: {
                    name
                },
                select: {
                    id: true,
                    name: true,
                    createdAt: true
                }
            });

            await tx.rolePermission.createMany({
                data: permissionRecords.map((permission) => ({
                    roleId: newRole.id,
                    permissionId: permission.id
                }))
            });

            return newRole;
        });
    }

    async updateRolePermissions(roleId: string, permissions: Permissions[]): Promise<UpdatedRolePermissionsPayloadType | null> {
        return await prisma.$transaction(async (tx) => {
            const existingRole = await tx.role.findUnique({
                where: {
                    id: roleId,
                    isDeleted: false
                },
                select: {
                    id: true,
                    name: true,
                    isSystem: true
                }
            });

            if (!existingRole) {
                throw new AppError(404, "Role not found");
            }

            ensureIsRoleEditable({ isSystem: existingRole.isSystem });

            const allowedPermissions = ROLE_ASSIGNABLE_PERMISSIONS[existingRole.name];

            if (!allowedPermissions) {
                throw new AppError(400, "Permissions cannot be assigned to this role");
            }

            const invalidPermissions = permissions.filter((permission) => !allowedPermissions.includes(permission));

            if (invalidPermissions.length > 0) {
                throw new AppError(400, `These permissions cannot be assigned to ${existingRole.name}: ${invalidPermissions.join(", ")}`);
            }

            const permissionRecords = await tx.permission.findMany({
                where: {
                    name: {
                        in: permissions
                    }
                },
                select: {
                    id: true,
                    name: true
                }
            });

            if (permissionRecords.length !== permissions.length) {
                throw new AppError(500, "Some permissions are missing from the database");
            }

            // remove the existing permissions
            await tx.rolePermission.deleteMany({
                where: {
                    roleId
                }
            });

            if (permissionRecords.length > 0) {
                await tx.rolePermission.createMany({
                    data: permissionRecords.map((permission) => ({
                        roleId,
                        permissionId: permission.id
                    }))
                });
            }

            const updatedRole = await tx.role.findUnique({
                where: {
                    id: roleId
                },
                select: {
                    id: true,
                    name: true,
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
            });

            return updatedRole;
        });
    }

    async deleteRole(roleId: string): Promise<void> {
        await prisma.$transaction(async (tx) => {
            const existingRole = await tx.role.findUnique({
                where: {
                    id: roleId,
                    isDeleted: false
                },
                select: {
                    name: true,
                    isSystem: true,
                    _count: {
                        select: {
                            userRoles: true
                        }
                    }
                }
            });

            if (!existingRole) {
                throw new AppError(404, "Role not found");
            }

            ensureIsRoleDeletable({ isSystem: existingRole.isSystem });

            if (existingRole._count.userRoles > 0) {
                throw new AppError(400, "Role assigned to user");
            }

            await tx.role.update({
                where: {
                    id: roleId,
                    isDeleted: false
                },
                data: {
                    isDeleted: true,
                    deletedAt: new Date()
                }
            });

            await tx.rolePermission.deleteMany({
                where: {
                    roleId
                }
            });
        });
    }

    async assignRoleToUser(targetUserId: string, targetRoleIds: string[], actorUserId: string): Promise<UserRoleAssignReturnType> {
        return await prisma.$transaction(async (tx) => {
            const actorUserRoles = await tx.userRole.findMany({
                where: {
                    userId: actorUserId,
                    role: {
                        isDeleted: false
                    }
                },
                select: {
                    role: {
                        select: {
                            name: true
                        }
                    }
                }
            });

            const actorRoles = actorUserRoles.map((userRole) => userRole.role.name);

            const allowedAssignableRoles = getAssignableRoles(actorRoles);

            if (allowedAssignableRoles.length === 0) {
                throw new AppError(403, "Not allowed to assign roles");
            }

            const targetUser = await tx.user.findUnique({
                where: {
                    id: targetUserId
                },
                select: {
                    id: true,
                    userRoles: {
                        select: {
                            role: {
                                select: {
                                    id: true
                                }
                            }
                        }
                    }
                }
            });

            if (!targetUser) {
                throw new AppError(404, "Target user not found");
            }

            const alreadyAssignedRoleIds = targetUser.userRoles.map((userRole) => userRole.role.id);
            const hasAlreadyAssignedRoleIds = targetRoleIds.every((roleId) => alreadyAssignedRoleIds.includes(roleId));

            if (hasAlreadyAssignedRoleIds) {
                throw new AppError(400, "Target user already has requested roles");
            }

            const requestedRoles = await tx.role.findMany({
                where: {
                    id: {
                        in: targetRoleIds
                    },
                    isDeleted: false
                },
                select: {
                    id: true,
                    name: true
                }
            });

            if (requestedRoles.length !== targetRoleIds.length) {
                throw new AppError(400, "One or more roles are invalid or deleted");
            }

            const allRolesAllowed = requestedRoles.every((role) => allowedAssignableRoles.includes(role.name));

            if (!allRolesAllowed) {
                throw new AppError(400., "Cannot assign one or more of these roles");
            }

            await tx.userRole.createMany({
                data: requestedRoles.map((role) => ({
                    roleId: role.id,
                    userId: targetUserId
                })),
                skipDuplicates: true // Existing user-role pairs are ignored
            });

            return {
                userId: targetUserId,
                roles: requestedRoles.map((role) => ({
                    id: role.id,
                    name: role.name
                }))
            };
        });
    }

    async revokeRoleFromUser(
        targetUserId: string,
        targetRoleId: string,
        actorUserId: string
    ): Promise<RevokeRoleToUserReturntype> {
        return await prisma.$transaction(async (tx) => {
            const actorUserRoles = await tx.userRole.findMany({
                where: {
                    userId: actorUserId,
                    role: {
                        isDeleted: false
                    }
                },
                select: {
                    role: {
                        select: {
                            name: true
                        }
                    }
                }
            });

            const actorRoles = actorUserRoles.map((userRole) => userRole.role.name);

            const allowedRevocableRoles = getAssignableRoles(actorRoles);

            if (allowedRevocableRoles.length === 0) {
                throw new AppError(403, "Not allowed to revoke roles");
            }

            const targetUser = await tx.user.findUnique({
                where: {
                    id: targetUserId
                },
                select: {
                    id: true,
                    userRoles: {
                        select: {
                            roleId: true
                        }
                    }
                }
            });

            if (!targetUser) {
                throw new AppError(404, "Target user not found");
            }

            const hasRevocableRole = targetUser.userRoles.some((userRole) => userRole.roleId === targetRoleId);

            if (!hasRevocableRole) {
                throw new AppError(400, "Target user does not have this role");
            }

            const requestedRevocableRole = await tx.role.findUnique({
                where: {
                    id: targetRoleId,
                    isDeleted: false
                },
                select: {
                    id: true,
                    name: true
                }
            });

            if (!requestedRevocableRole) {
                throw new AppError(404, "Role not found");
            }

            const hasPermissionToRevoke = allowedRevocableRoles.includes(requestedRevocableRole.name);

            if (!hasPermissionToRevoke) {
                throw new AppError(400, "Can not revoke this role");
            }

            await tx.userRole.deleteMany({
                where: {
                    userId: targetUserId,
                    roleId: targetRoleId
                }
            });

            return {
                userId: targetUserId,
                existingRoles: await tx.userRole.findMany({
                    where: {
                        userId: targetUserId
                    },
                    select: {
                        role: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    }
                })
            };
        });
    }

    async getUserPermissions(userId: string): Promise<UserWithPermissionsPayloadType | null> {
        return await prisma.user.findUnique({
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
                                name: true,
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
    }
}