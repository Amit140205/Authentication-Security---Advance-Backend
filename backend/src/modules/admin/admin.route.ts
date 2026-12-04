import express from "express";
import { authenticationMiddleware } from "../../utils/middlewares/authentication.middleware.js";
import { authorizationMiddleware } from "../../utils/middlewares/authorization.middleware.js";
import { Permissions } from "../../../generated/prisma/index.js";
import { assignRoleToUserController, createRoleWithPermissionsController, deleteRoleController, getAllPermissionsController, getAllRolesController, getAllUsersController, getPermissionDetailsController, getRoleByRoleIdController, getUserPermissionsController, getUsersByPermissionController, revokeRoleFromUserController, updateRolePermissionsController } from "./admin.controller.js";
import { validate } from "../../utils/middlewares/validate.middleware.js";
import { createRoleSchema, permissionIdParamsSchema, revokeRoleSchema, roleIdParamsSchema, updateRolePermissionsSchema, userIdParamsSchema, } from "./admin.schema.js";

const router = express.Router();

router.route("/all-users").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_USERS]),
    getAllUsersController
);

router.route("/all-roles").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    getAllRolesController
);

router.route("/all-permissions").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    getAllPermissionsController
);

router.route("/roles/:roleId").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(roleIdParamsSchema, "params"),
    getRoleByRoleIdController
);

router.route("/permissions/:permissionId/roles").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(permissionIdParamsSchema, "params"),
    getPermissionDetailsController
);

router.route("/permissions/:permissionId/users").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(permissionIdParamsSchema, "params"),
    getUsersByPermissionController
);

router.route("/create-role").post(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(createRoleSchema, "body"),
    createRoleWithPermissionsController
);

router.route("/update-role-permissions/:roleId").patch(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(roleIdParamsSchema, "params"),
    validate(updateRolePermissionsSchema, "body"),
    updateRolePermissionsController
);

router.route("/delete-role/:roleId").delete(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(roleIdParamsSchema, "params"),
    deleteRoleController
);

router.route("/roles/user/:userId").post(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(userIdParamsSchema, "params"),
    assignRoleToUserController
);

router.route("/roles/user/:userId/revoke-role/:roleId").delete(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(revokeRoleSchema, "params"),
    revokeRoleFromUserController
);

router.route("/users/:userId/permissions").get(
    authenticationMiddleware,
    authorizationMiddleware([Permissions.MANAGE_ROLES]),
    validate(userIdParamsSchema, "params"),
    getUserPermissionsController
);

export default router;