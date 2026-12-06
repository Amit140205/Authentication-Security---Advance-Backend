import { Prisma } from "../../../../generated/prisma/index.js";

export type AuthAccountWithPayloadType = Prisma.AuthAccountGetPayload<{
    select: {
        user: {
            select: {
                id: true;
                email: true;
                isEmailVerified: true;
                provider: true;
                createdAt: true;
            }
        }
    };
}>;

export type GoogleProfileDTO = {
    providerAccountId: string;
    email: string;
    emailVerified: boolean;
    name?: string;
    picture?: string;
};