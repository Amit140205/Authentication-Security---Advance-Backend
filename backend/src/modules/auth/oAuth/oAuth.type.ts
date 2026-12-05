import { Prisma } from "../../../../generated/prisma/index.js";

export type AuthAccountWithPayloadType = Prisma.AuthAccountGetPayload<{
    include: {
        user: true;
    };
}>;