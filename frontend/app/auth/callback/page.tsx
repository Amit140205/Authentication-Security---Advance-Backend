"use client";

import { rotateSessionTokens } from '@/utils/api';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef } from 'react';

function OAuthCallbackPage() {
    const router = useRouter();
    const hasProcessed = useRef(false);
    useEffect(() => {
        if (hasProcessed.current) return;
        hasProcessed.current = true;
        const sessionManage = async () => {
            try {
                const { accessToken } = await rotateSessionTokens();
                localStorage.setItem("accessToken", accessToken);
                router.replace("/dashboard");
            } catch (error) {
                console.error(`OAuth callback error: ${error}`);
                router.replace("/");
            }
        };

        sessionManage();
    }, []);
    return (
        <div>
            Completing Google authentication...
        </div>
    );
}

export default OAuthCallbackPage;
