import { AuthProvider } from "../../../../generated/prisma/index.js";
import { UserResponseType } from "../auth.type.js";
import { AuthAccountWithPayloadType } from "./oAuth.type.js";

export interface IOAuthRepository {
    findOAuthAccount(provider: AuthProvider, providerAccountId: string): Promise<AuthAccountWithPayloadType | null>;

    linkAuthAccount(data: {
        userId: string;
        provider: AuthProvider;
        providerAccountId: string;
        isEmailVerified: boolean
    }): Promise<UserResponseType>;

    createUserAndAuthAccount(data: {
        email: string;
        isEmailVerified: boolean;
        provider: AuthProvider;
        providerAccountId: string;
    }): Promise<UserResponseType>;
}