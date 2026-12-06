import axios, { AxiosInstance } from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL;

const apiClient: AxiosInstance = axios.create({
    baseURL: BACKEND_URL,
    timeout: 60000,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
    },
    withCredentials: true
});

export const getGoogleOAuthUrl = async () => {
    const result = await apiClient.get("/api/v1/oAuth/google");
    const { data } = result.data;
    const googleOAuthUrl = data?.url;

    return googleOAuthUrl;
}