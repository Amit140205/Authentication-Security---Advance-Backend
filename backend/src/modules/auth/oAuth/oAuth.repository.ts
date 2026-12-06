import { AuthProvider } from "../../../../generated/prisma/index.js";
import prisma from "../../../lib/prisma.js";
import { UserResponseType } from "../auth.type.js";
import { IOAuthRepository } from "./oAuth.interface.js";
import { AuthAccountWithPayloadType } from "./oAuth.type.js";

export class OAuthRepository implements IOAuthRepository {
    async findOAuthAccount(provider: AuthProvider, providerAccountId: string): Promise<AuthAccountWithPayloadType | null> {
        return await prisma.authAccount.findUnique({
            where: {
                provider_providerAccountId: {
                    provider,
                    providerAccountId
                }
            },
            select: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        isEmailVerified: true,
                        provider: true,
                        createdAt: true
                    }
                }
            }
        });
    }

    async linkAuthAccount(data: {
        userId: string;
        provider: AuthProvider;
        providerAccountId: string;
        isEmailVerified: boolean;
    }): Promise<UserResponseType> {
        return await prisma.$transaction(async (tx) => {
            await tx.authAccount.create({
                data: {
                    userId: data.userId,
                    provider: data.provider,
                    providerAccountId: data.providerAccountId
                }
            });

            const updatedUser = await tx.user.update({
                where: {
                    id: data.userId
                },
                data: {
                    provider: data.provider,
                    isEmailVerified: data.isEmailVerified
                },
                select: {
                    id: true,
                    email: true,
                    isEmailVerified: true,
                    provider: true,
                    createdAt: true
                }
            });

            return updatedUser;
        });
    }

    async createUserAndAuthAccount(data: {
        email: string;
        isEmailVerified: boolean;
        provider: AuthProvider;
        providerAccountId: string;
    }): Promise<UserResponseType> {
        return await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email: data.email,
                    isEmailVerified: data.isEmailVerified,
                    provider: data.provider
                },
                select: {
                    id: true,
                    email: true,
                    isEmailVerified: true,
                    provider: true,
                    createdAt: true
                }
            });

            await tx.authAccount.create({
                data: {
                    userId: user.id,
                    provider: data.provider,
                    providerAccountId: data.providerAccountId
                }
            });

            return user;
        });
    }
}