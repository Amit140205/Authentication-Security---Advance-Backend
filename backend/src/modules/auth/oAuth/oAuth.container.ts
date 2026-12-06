import { authRepository } from "../auth.container.js";
import { OAuthRepository } from "./oAuth.repository.js";
import { OAuthService } from "./oAuth.service.js";

const oAuthRepository = new OAuthRepository();
export const oAuthService = new OAuthService(oAuthRepository, authRepository);