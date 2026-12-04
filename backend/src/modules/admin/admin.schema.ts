import z from "zod";
import { Permissions, Roles } from "../../../generated/prisma/index.js";

const ALL_PERMISSIONS = Object.values(Permissions);
const ALL_ROLES = Object.values(Roles);

export const roleIdParamsSchema = z.object({
    roleId: z.uuid()
}).strict();

export const userIdParamsSchema = z.object({
    userId: z.uuid()
}).strict();

export const permissionIdParamsSchema = z.object({
    permissionId: z.uuid()
}).strict();

export const createRoleSchema = z.object({
    name: z.enum(ALL_ROLES, "Invalid role name"),

    permissions: z.array(z.enum(ALL_PERMISSIONS))
        .min(1, "At least one permission must be assigned")
        .max(ALL_PERMISSIONS.length, `Cannot assign more than ${ALL_PERMISSIONS.length} permissions`)
        .refine(
            (permissions) => new Set(permissions).size === permissions.length,
            {
                "message": "Duplicate permissions are not allowed"
            }
        )
}).strict();

export const updateRolePermissionsSchema = z.object({
    permissions: z.array(z.enum(ALL_PERMISSIONS))
        .max(ALL_PERMISSIONS.length, `Cannot assign more than ${ALL_PERMISSIONS.length} permissions`)
        .refine(
            (permissions) => new Set(permissions).size === permissions.length,
            {
                "message": "Duplicate permissions are not allowed"
            }
        )
}).strict();

export const assignRoleSchema = z.object({
    roleIds: z.array(z.uuid())
        .min(1, "At least one role must be assigned")
        .max(ALL_ROLES.length - 1, `Cannot assign more than ${ALL_ROLES.length - 1} roles`)
        .refine(
            (roleIds) => new Set(roleIds).size === roleIds.length,
            {
                "message": "Duplicate roles are not allowed"
            }
        )
});

export const revokeRoleSchema = z.object({
    userId: z.uuid(),
    roleId: z.uuid()
}).strict();

export type CreateRoleDTO = z.infer<typeof createRoleSchema>;
export type UpdateRolePermissionsDTO = z.infer<typeof updateRolePermissionsSchema>;
export type AssignRoleDTO = z.infer<typeof assignRoleSchema>;