"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LoginRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7F8]">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#FFE5D7] border-t-[#FF5830]" />
    </div>
  );
}
