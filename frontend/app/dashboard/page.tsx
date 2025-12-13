"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>();

  useEffect(() => {
    async function checkAuth() {
      const res = await fetch("http://localhost:4000/me", {
        credentials: "include",
      });

      if (!res.ok) {
        router.replace("/");
        return;
      }
      const data = await res.json();
      setUser(data);


      setLoading(false);
    }

    checkAuth();
  }, [router]);

  if (loading) return <p>Loading...</p>;

  return <div>
    <h1 className="text-xl font-bold">Dashboard</h1>
    <pre>{JSON.stringify(user, null, 2)}</pre>
  </div>
}
