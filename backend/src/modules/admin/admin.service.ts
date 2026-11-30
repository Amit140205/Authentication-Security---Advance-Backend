import { User } from "../../../generated/prisma/index.js";
import { AppError } from "../../utils/errors/AppError.js";
import { IAdminRepository } from "./admin.interface.js";
import { toAllRolesResponse, toRoleResponse } from "./admin.mapper.js";
import { AssignRoleDTO, CreateRoleDTO, UpdateRolePermissionsDTO } from "./admin.schema.js";
import { NewRoleReturnType, ReturnAllRolesType, ReturnRoleType, RevokeRoleToUserReturntype, UpdatedRolePermissionsPayloadType } from "./admin.type.js";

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

        return {
            role: updatedRole
        };
    }

    async deleteRoleController(roleId: string): Promise<void> {
        await this.adminRepo.deleteRole(roleId);
    }

    async assignRoleToUser(
        targetUserId: string,
        data: AssignRoleDTO,
        actorUserId: string
    ) {
        const result = await this.adminRepo.assignRoleToUser(targetUserId, data.roleIds, actorUserId);
        return result;
    }

    async revokeRoleFromUser(
        targetUserId: string,
        targetRoleId: string,
        actorUserId: string
    ): Promise<RevokeRoleToUserReturntype> {
        const result = await this.adminRepo.revokeRoleFromUser(targetUserId, targetRoleId, actorUserId);
        return result;
    }

    async getUserPermissions(userId: string) {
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
}