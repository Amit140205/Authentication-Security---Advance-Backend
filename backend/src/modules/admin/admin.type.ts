import { Prisma } from "../../../generated/prisma/index.js";

export type AllRolesWithPayloadType = Prisma.RoleGetPayload<{
    select: {
        id: true;
        name: true;
        createdAt: true;

        userRoles: {
            select: {
                userId: true;
            };
        },

        rolePermissions: {
            select: {
                permission: {
                    select: {
                        id: true;
                        name: true;
                    };
                };
            };
        };
    },
}>;

export type RoleWithPayloadType = Prisma.RoleGetPayload<{
    select: {
        id: true;
        name: true;
        createdAt: true;

        userRoles: {
            select: {
                user: {
                    select: {
                        id: true;
                        email: true;
                        createdAt: true;
                    };
                };
                assignedAt: true;
            };
        },

        rolePermissions: {
            select: {
                permission: {
                    select: {
                        id: true;
                        name: true;
                    };
                };
                assignedAt: true;
            };
        };
    },
}>;

export type ReturnAllRolesType = {
    id: string;
    name: string;
    createdAt: Date;
    usersCount: number;
    permissions: {
        id: string;
        name: string;
    }[];
    permissionsCount: number;
}[];

export type ReturnRoleType = {
    id: string;
    name: string;
    createdAt: Date;
    usersCount: number;
    users: {
        id: string;
        email: string;
        createdAt: Date;
        assignedAt: Date;
    }[];
    permissions: {
        id: string;
        name: string;
        assignedAt: Date;
    }[];
};

export type UpdatedRolePermissionsPayloadType = Prisma.RoleGetPayload<{
    select: {
        id: true;
        name: true;

        rolePermissions: {
            select: {
                permission: {
                    select: {
                        id: true;
                        name: true;
                    };
                };
            };
        };
    };
}>;

export type NewRoleReturnType = {
    id: string;
    name: string;
    createdAt: Date;
};

export type UserRoleAssignReturnType = {
    userId: string;
    roles: {
        id: string;
        name: string;
    }[];
};

export type RevokeRoleToUserReturntype = {
    userId: string;
    existingRoles: {
        role: {
            id: string;
            name: string;
        };
    }[];
};

export type UserWithPermissionsPayloadType = Prisma.UserGetPayload<{
    select: {
        id: true;
        userRoles: {
            select: {
                role: {
                    select: {
                        id: true;
                        name: true;
                        rolePermissions: {
                            select: {
                                permission: {
                                    select: {
                                        id: true;
                                        name: true;
                                    };
                                };
                            };
                        };
                    };
                };
            };
        };
    };
}>;

export type GetAllPermissionsPayloadType = Prisma.PermissionGetPayload<{
    select: {
        id: true;
        name: true;
    };
}>;

export type GetPermissionDetailsPayloadType = Prisma.PermissionGetPayload<{
    select: {
        id: true;
        name: true;
        rolePermissions: {
            select: {
                role: {
                    select: {
                        id: true;
                        name: true;
                    };
                };
            };
        };
    };
}>;

export type GetUsersByPermissionPayloadType = Prisma.PermissionGetPayload<{
    select: {
        id: true;
        name: true;
        rolePermissions: {
            select: {
                role: {
                    select: {
                        userRoles: {
                            select: {
                                user: {
                                    select: {
                                        id: true;
                                        email: true;
                                    };
                                };
                            };
                        };
                    };
                };
            };
        };
    };
}>;