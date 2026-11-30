import { Permissions, Roles, User } from "../../../generated/prisma/index.js";
import { AllRolesWithPayloadType, NewRoleReturnType, RevokeRoleToUserReturntype, RoleWithPayloadType, UpdatedRolePermissionsPayloadType, UserRoleAssignReturnType, UserWithPermissionsPayloadType } from "./admin.type.js";

export interface IAdminRepository {
    getAllUsers(): Promise<User[]>;

    getAllRoles(): Promise<AllRolesWithPayloadType[]>;

    getRoleByRoleId(roleId: string): Promise<RoleWithPayloadType | null>;

    createRoleWithPermissions(name: Roles, permissions: Permissions[]): Promise<NewRoleReturnType>;

    updateRolePermissions(roleId: string, permissions: Permissions[]): Promise<UpdatedRolePermissionsPayloadType | null>;

    deleteRole(roleId: string): Promise<void>;

    assignRoleToUser(targetUserId: string, targetRoleIds: string[], actorUserId: string): Promise<UserRoleAssignReturnType>;

    revokeRoleFromUser(targetUserId: string, targetRoleId: string, actorUserId: string): Promise<RevokeRoleToUserReturntype>;

    getUserPermissions(userId: string): Promise<UserWithPermissionsPayloadType | null>;
}