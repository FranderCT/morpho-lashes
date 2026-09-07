"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { signOutService } from "@/modules/auth/services/auth-service";

export function useSignOut() {
  const { replace } = useRouter();
  const queryClient = useQueryClient();

  return useCallback(async () => {
    await signOutService();
    queryClient.clear();
    replace("/login");
  }, [queryClient, replace]);
}
