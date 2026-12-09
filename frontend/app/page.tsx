import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 text-white">
      <Card className="w-full max-w-md border-zinc-800 bg-zinc-950 text-white shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-3xl font-bold">
            Welcome
          </CardTitle>
          <CardDescription>
            Authentication Portal
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <Link href="/login" className="w-full">
            <Button className="w-full bg-white text-black hover:bg-zinc-200 cursor-pointer">
              Login
            </Button>
          </Link>

          <Link href="/register" className="w-full">
            <Button
              variant="outline"
              className="w-full border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800
               hover:text-white cursor-pointer"
            >
              Create Account
            </Button>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}

export default HomePage;
