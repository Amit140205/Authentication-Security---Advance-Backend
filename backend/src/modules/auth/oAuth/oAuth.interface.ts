import { AuthAccount, AuthProvider } from "../../../../generated/prisma/index.js";
import { AuthAccountWithPayloadType } from "./oAuth.type.js";

export interface IOAuthRepository {
    findOAuthAccount(provider: AuthProvider, providerAccountId: string): Promise<AuthAccountWithPayloadType | null>;

    createAuthAccount(data: { userId: string, provider: AuthProvider, providerAccountId: string; }): Promise<AuthAccount>;
}