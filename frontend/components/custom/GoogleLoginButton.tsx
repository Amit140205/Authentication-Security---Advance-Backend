"use client";

import React from 'react';
import { Button } from '../ui/button';
import { getGoogleOAuthUrl } from '@/utils/api';

function GoogleLoginButton() {

    const handleGoogleLogin = async () => {
        try {
            const googleUrl = await getGoogleOAuthUrl();
            window.location.href = googleUrl;
        } catch (error) {
            console.error(error);
            alert("Failed to start Google login");
        }
    };

    return (
        <Button onClick={handleGoogleLogin} className={"rounded-md border border-white px-4 py-2 cursor-pointer hover:bg-gray-800"}>
            Continue with Google
        </Button>
    );
}

export default GoogleLoginButton;
