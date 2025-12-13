"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      const res = await fetch("http://localhost:4000/me", {
        credentials: "include",
      });

      if (res.ok) {
        // ✅ Already logged in
        router.replace("/dashboard");
      }
    }

    checkAuth();
  }, [router]);

  const loginWithX = () => {
    window.location.href = "http://localhost:4000/auth/x";
  };

  return (
    <main className="h-screen flex items-center justify-center">
      <button
        onClick={loginWithX}
        className="px-6 py-3 bg-black text-white rounded-lg"
      >
        Login with X
      </button>
    </main>
  );
}
