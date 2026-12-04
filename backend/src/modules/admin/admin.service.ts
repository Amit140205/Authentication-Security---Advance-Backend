import { Permissions, Roles, User } from "../../../generated/prisma/index.js";
import { permissionsService } from "../../services/permissions.service.js";
import { AppError } from "../../utils/errors/AppError.js";
import { IAdminRepository } from "./admin.interface.js";
import { toAllRolesResponse, toRoleResponse } from "./admin.mapper.js";
import { AssignRoleDTO, CreateRoleDTO, UpdateRolePermissionsDTO } from "./admin.schema.js";
import { GetAllPermissionsPayloadType, GetPermissionDetailsPayloadType, NewRoleReturnType, ReturnAllRolesType, ReturnRoleType, RevokeRoleToUserReturntype, UpdatedRolePermissionsPayloadType } from "./admin.type.js";

export class AdminService {
    constructor(private adminRepo: IAdminRepository) { }

    async getAllUsers(): Promise<{
        users: User[];
    }> {
        const users = await this.adminRepo.getAllUsers();

        return {
            users
        };
    }

    async getAllRoles(): Promise<{
        roles: ReturnAllRolesType;
    }> {
        const roles = await this.adminRepo.getAllRoles();

        return {
            roles: toAllRolesResponse(roles)
        };
    }

    async getAllPermissions(): Promise<GetAllPermissionsPayloadType[]> {
        return await this.adminRepo.getAllPermissions();
    }

    async getRoleByRoleId(roleId: string): Promise<{
        role: ReturnRoleType;
    }> {
        const role = await this.adminRepo.getRoleByRoleId(roleId);

        if (!role) {
            throw new AppError(404, "Role not found");
        }

        return {
            role: toRoleResponse(role)
        };
    }

    async createRoleWithPermissions(data: CreateRoleDTO): Promise<{
        role: NewRoleReturnType;
    }> {
        const { name, permissions } = data;
        const role = await this.adminRepo.createRoleWithPermissions(name, permissions);

        return {
            role
        };
    }

    async updateRolePermissions(roleId: string, data: UpdateRolePermissionsDTO): Promise<{
        role: UpdatedRolePermissionsPayloadType | null;
    }> {
        const { permissions } = data;

        const updatedRole = await this.adminRepo.updateRolePermissions(roleId, permissions);

        // cache invalidation
        await permissionsService.invalidateRoleUsers(roleId);

        return {
            role: updatedRole
        };
    }

    async deleteRole(roleId: string): Promise<void> {
        await this.adminRepo.deleteRole(roleId);
        // cache invalidation
        await permissionsService.invalidateRoleUsers(roleId);
    }

    async assignRoleToUser(
        targetUserId: string,
        data: AssignRoleDTO,
        actorUserId: string
    ) {
        const result = await this.adminRepo.assignRoleToUser(targetUserId, data.roleIds, actorUserId);

        // cache invalidation
        await permissionsService.invalidateUserPermissions(targetUserId);
        return result;
    }

    async revokeRoleFromUser(
        targetUserId: string,
        targetRoleId: string,
        actorUserId: string
    ): Promise<RevokeRoleToUserReturntype> {
        const result = await this.adminRepo.revokeRoleFromUser(targetUserId, targetRoleId, actorUserId);

        // cache invalidation
        await permissionsService.invalidateUserPermissions(targetUserId);
        return result;
    }

    async getUserPermissions(userId: string): Promise<{
        userId: string;
        rolesCount: number;
        roles: { id: string, name: Roles; }[];
        permissionsCount: number;
        permissions: { id: string, name: Permissions; }[];
    }> {
        const userWithPermissions = await this.adminRepo.getUserPermissions(userId);

        if (!userWithPermissions) {
            throw new AppError(404, "User not found");
        }

        const permissions = userWithPermissions.userRoles.flatMap((userRole) => (
            userRole.role.rolePermissions.map((rolePermission) => ({ id: rolePermission.permission.id, name: rolePermission.permission.name }))
        ));

        const uniquePermissions = [
            ...new Map(
                permissions.map((permission) => [permission.id, permission])
            ).values()
        ];

        return {
            userId: userWithPermissions.id,
            rolesCount: userWithPermissions.userRoles.map((userRole) => userRole.role.id).length,
            roles: userWithPermissions.userRoles.map((userRole) => ({ id: userRole.role.id, name: userRole.role.name })),
            permissionsCount: uniquePermissions.length,
            permissions: uniquePermissions
        };
    }

    async getPermissionDetails(permissionId: string): Promise<GetPermissionDetailsPayloadType> {
        const permission = await this.adminRepo.getPermissionDetails(permissionId);

        if (!permission) {
            throw new AppError(404, "Permission not found");
        }

        return permission;
    }

    async getUsersByPermission(permissionId: string): Promise<{
        id: string;
        name: string;
        users: {
            id: string;
            email: string;
        }[];
    }> {
        const permissions = await this.adminRepo.getUsersByPermission(permissionId);

        if (!permissions) {
            throw new AppError(404, "Permission not found");
        }

        const users = permissions.rolePermissions.flatMap((rolePermission) => (
            rolePermission.role.userRoles.map((userRole) => ({
                id: userRole.user.id,
                email: userRole.user.email
            }))
        ));

        const uniqueUsers = [
            ...new Map(users.map((user) => [user.id, user])).values()
        ];

        return {
            id: permissions.id,
            name: permissions.name,
            users: uniqueUsers
        };
    }
}