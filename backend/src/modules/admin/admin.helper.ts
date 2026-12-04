import { Roles } from "../../../generated/prisma/index.js";
import { AppError } from "../../utils/errors/AppError.js";
import { ASSIGNABLE_ROLE } from "./admin.constant.js";

export const getAssignableRoles = (roles: Roles[]): readonly Roles[] => {
    if (roles.includes(Roles.SUPER_ADMIN)) {
        return ASSIGNABLE_ROLE[Roles.SUPER_ADMIN] || [];
    }

    if (roles.includes(Roles.ADMIN)) {
        return ASSIGNABLE_ROLE[Roles.ADMIN] || [];
    }

    return [];
};

export const ensureIsRoleEditable = (role: { isSystem: boolean; }) => {
    if (role.isSystem) {
        throw new AppError(403, "System roles can not be modified");
    }
};

export const ensureIsRoleDeletable = (role: { isSystem: boolean; }) => {
    if (role.isSystem) {
        throw new AppError(403, "System roles can not be deleted");
    }
};