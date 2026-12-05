import { AuthAccount, AuthProvider } from "../../../../generated/prisma/index.js";
import prisma from "../../../lib/prisma.js";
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
            include: {
                user: true
            }
        });
    }

    async createAuthAccount(data: { userId: string; provider: AuthProvider; providerAccountId: string; }): Promise<AuthAccount> {
        return await prisma.authAccount.create({
            data
        });
    }
}