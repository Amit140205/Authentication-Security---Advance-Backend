import { Request, Response } from "express";
import { catchAsync } from "../../utils/helpers/catchAsync.helper.js";
import { sendResponse } from "../../utils/helpers/sendResponse.helper.js";
import { adminService } from "./admin.container.js";

export const getAllUsersController = catchAsync(async (_req: Request, res: Response) => {

    const result = await adminService.getAllUsers();

    sendResponse(res, 200, {
        success: true,
        message: "All users fetched successfully",
        data: result
    });
});

export const getAllRolesController = catchAsync(async (_req: Request, res: Response) => {
    const result = await adminService.getAllRoles();

    sendResponse(res, 200, {
        success: true,
        message: "All roles fetched successfully",
        data: result
    });
});

export const getAllPermissionsController = catchAsync(async (_req: Request, res: Response) => {
    const result = await adminService.getAllPermissions();

    sendResponse(res, 200, {
        success: true,
        message: "All permissions fetched successfully",
        data: result
    });
});

export const getRoleByRoleIdController = catchAsync(async (req: Request, res: Response) => {
    const { roleId } = req.params;
    const result = await adminService.getRoleByRoleId(roleId as string);

    sendResponse(res, 200, {
        success: true,
        message: "Role fetched successfully",
        data: result
    });
});

export const createRoleWithPermissionsController = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.createRoleWithPermissions(req.body);

    sendResponse(res, 200, {
        success: true,
        message: "Role created successfully with permissions",
        data: result
    });
});

export const updateRolePermissionsController = catchAsync(async (req: Request, res: Response) => {
    const { roleId } = req.params;
    const result = await adminService.updateRolePermissions(roleId as string, req.body);

    sendResponse(res, 200, {
        success: true,
        message: "Role permissions updated successfully",
        data: result
    });
});

export const deleteRoleController = catchAsync(async (req: Request, res: Response) => {
    const { roleId } = req.params;
    await adminService.deleteRole(roleId as string);

    sendResponse(res, 200, {
        success: true,
        message: "Role deleted successfully"
    });
});

export const assignRoleToUserController = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.assignRoleToUser(req.params?.userId as string, req.body, req.user?.userId as string);

    sendResponse(res, 200, {
        success: true,
        message: "Role assigned to user successfully",
        data: result
    });
});

export const revokeRoleFromUserController = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.revokeRoleFromUser(
        req.params?.userId as string,
        req.params?.roleId as string,
        req.user?.userId as string
    );

    sendResponse(res, 200, {
        success: true,
        message: "Role revoked from user successfully",
        data: result
    });
});

export const getUserPermissionsController = catchAsync(async (req: Request, res: Response) => {
    const { userId } = req.params;
    const result = await adminService.getUserPermissions(userId as string);

    sendResponse(res, 200, {
        success: true,
        message: "User permissions fetched successfully",
        data: result
    });
});

export const getPermissionDetailsController = catchAsync(async (req: Request, res: Response) => {
    const { permissionId } = req.params;
    const result = await adminService.getPermissionDetails(permissionId as string);

    sendResponse(res, 200, {
        success: true,
        message: "Permission details fetched successfully",
        data: result
    });
});

export const getUsersByPermissionController = catchAsync(async (req: Request, res: Response) => {
    const { permissionId } = req.params;

    const result = await adminService.getUsersByPermission(permissionId as string);

    sendResponse(res, 200, {
        success: true,
        message: "Users with this permission fetched successfully",
        data: result
    });
});