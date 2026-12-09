
"use client";

import React from "react";
import { Button } from "../ui/button";
import { getGoogleOAuthUrl } from "@/utils/api";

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
    <Button
      type="button"
      onClick={handleGoogleLogin}
      variant="outline"
      className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800 hover:text-white cursor-pointer"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        className="mr-2 h-5 w-5"
      >
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.72 7.18l7.98 6.19c4.65-4.3 7.78-10.62 7.78-17.84z"
        />
        <path
          fill="#FBBC05"
          d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.12.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.86.93 7.52 2.56 10.78l7.98-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.91-5.61l-7.98-6.19c-2.22 1.49-5.07 2.38-7.93 2.38-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      Continue with Google
    </Button>
  );
}

export default GoogleLoginButton;
