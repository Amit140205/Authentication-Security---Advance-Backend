import axios, { AxiosInstance } from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

const apiClient: AxiosInstance = axios.create({
    baseURL: BACKEND_URL,
    timeout: 60000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
    },
    withCredentials: true
});

export const getGoogleOAuthUrl = async (): Promise<string> => {
    const result = await apiClient.get("/api/v1/oAuth/google");
    const { data } = result.data;
    const googleOAuthUrl = data?.url;

    return googleOAuthUrl;
};

export const rotateSessionTokens = async (): Promise<{ accessToken: string; }> => {
    const result = await apiClient.post("/api/v1/auth/refresh-token");
    const { data } = result.data;
    return data;
};

export const getCurrentUser = async (accessToken: string): Promise<{
    id: string;
    email: string;
    isEmailVerified: boolean;
    provider: string;
    createdAt: Date;
}> => {
    const result = await apiClient.get(
        "/api/v1/auth/me",
        {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        }
    );

    const { data } = result.data;
    return data.user;
};

export const registerUser = async (registrationData: {
    email: string;
    password: string;
    confirmPassword: string;
    captchaToken: string;
}) => {
    const result = await apiClient.post("/api/v1/auth/register", registrationData);
    const { success, message, data } = result.data;

    return {
        success,
        message,
        user: data?.user,
        accessToken: data?.accessToken
    };
};

export const loginUser = async (loginData: {
    email: string;
    password: string;
    captchaToken?: string;
}) => {
    const result = await apiClient.post("/api/v1/auth/login", loginData);
    const { success, message, data } = result.data;

    return {
        success,
        message,
        user: data?.user,
        accessToken: data?.accessToken
    };
};