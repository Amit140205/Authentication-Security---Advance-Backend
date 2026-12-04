import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.js";
import { Permissions } from "../../../generated/prisma/index.js";
import { permissionsService } from "../../services/permissions.service.js";
// import { logger } from "../../config/logger.config.js";

export const authorizationMiddleware = (requiredPermissions: Permissions[]) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const { user } = req;

            if (!user) {
                return next(new AppError(401, "Unauthorized"));
            }

            // const currentUser = await prisma.user.findUnique({
            //     where: {
            //         id: user.userId
            //     },
            //     include: {
            //         userRoles: {
            //             where: {
            //                 role: {
            //                     isDeleted: false
            //                 }
            //             },
            //             include: {
            //                 role: {
            //                     include: {
            //                         rolePermissions: {
            //                             include: {
            //                                 permission: true
            //                             }
            //                         }
            //                     }
            //                 }
            //             }
            //         }
            //     }
            // });

            // if (!currentUser) {
            //     return next(new AppError(404, "User not found"));
            // }

            // // logger.info(currentUser);

            // // extract all permissions
            // const permissions = currentUser.userRoles.flatMap((userRole) => (
            //     userRole.role.rolePermissions.map((rolePermission) => (
            //         rolePermission.permission.name
            //     ))
            // ));

            // const uniquePermissions = [...new Set(permissions)];


            // permissions caching
            const uniquePermissions = await permissionsService.getUserPermissions(user.userId);

            const hasPermissions = requiredPermissions.every((permissions) => (
                uniquePermissions.includes(permissions)
            ));

            if (!hasPermissions) {
                return next(new AppError(403, "Forbidden"));
            }

            next();

        } catch (error) {
            return next(error);
        }
    };
};