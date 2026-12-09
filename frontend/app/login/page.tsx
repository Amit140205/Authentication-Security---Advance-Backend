"use client";
import React, { useState } from "react";
import Link from "next/link";
import GoogleLoginButton from "@/components/custom/GoogleLoginButton";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import axios from "axios";
import { loginUser } from "@/utils/api";
import { useRouter } from "next/navigation";

function LoginPage() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const router = useRouter();

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const { success, message, accessToken } = await loginUser({
        email,
        password
      });

      if (!success) {
        setError(message);
        alert(message);
        return;
      }

      alert(message);
      localStorage.setItem("accessToken", accessToken);

      router.replace("/dashboard");
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setError(error.response?.data?.message || "Something went wrong");
      } else {
        setError("Login failed");
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
      <Card className="w-full max-w-md border-zinc-800 bg-zinc-950 text-white shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <Link
            href="/"
            className="mb-3 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            ← Back to Home
          </Link>

          <CardTitle className="text-2xl font-bold">
            Welcome back
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Enter your credentials to sign in.
          </CardDescription>

          {/* error */}
          {error && (
            <CardDescription className="text-sm text-red-500 text-center">
              {error}
            </CardDescription>
          )}

        </CardHeader>

        <CardContent className="space-y-5">
          <form
            className="space-y-4"
            onSubmit={handleSubmit}
          >
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                onChange={(e) => setEmail(e.target.value)}
                id="email"
                type="email"
                placeholder="you@example.com"
                required
                className="border-zinc-700 bg-zinc-900 text-white placeholder:text-zinc-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                onChange={(e) => setPassword(e.target.value)}
                id="password"
                type="password"
                placeholder="Enter your password"
                required
                className="border-zinc-700 bg-zinc-900 text-white placeholder:text-zinc-500"
              />
            </div>

            <Button disabled={loading} type="submit" className="w-full bg-white text-black hover:bg-zinc-200 cursor-pointer">
              {loading ? "Signing In...." : "Sign In"}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-zinc-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-zinc-950 px-2 text-zinc-500">
                Or continue with
              </span>
            </div>
          </div>

          <GoogleLoginButton />

          <p className="text-center text-sm text-zinc-400">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-white hover:underline"
            >
              Create account
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

export default LoginPage;
