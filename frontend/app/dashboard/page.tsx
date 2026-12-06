"use client";

import { getCurrentUser } from '@/utils/api';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';

function DashboardPage() {
    const [user, setUser] = useState<{
        id: string;
        email: string;
        isEmailVerified: boolean;
        provider: string;
        createdAt: Date;
    } | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    const router = useRouter();

    useEffect(() => {
        const fetchCurrentUser = async () => {
            const accessToken = localStorage.getItem("accessToken");

            if (!accessToken) {
                alert("Access token required");
                router.replace("/");
                return;
            }

            try {
                const user = await getCurrentUser(accessToken as string);

                setUser(user);
            } catch (error) {
                console.error(`Fetch current user error: ${error}`);
                localStorage.removeItem("accessToken");
                router.replace("/");
            } finally {
                setLoading(false);
            }
        };

        fetchCurrentUser();
    }, []);

    if (loading) {
        return (
            <div>Loading dashboard...</div>
        );
    }

    return (
        <div>
            {user && (
                <div>
                    <h1>Dashboard</h1>
                    <p>Id: {user.id}</p>
                    <p>Email: {user.email}</p>
                    <p>Email Verified: {String(user.isEmailVerified)}</p>
                    <p>Provider: {user.provider}</p>
                </div>
            )}
        </div>
    );
}

export default DashboardPage;
