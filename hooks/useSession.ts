import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/modules/auth/services/auth-service";

export function useSession() {
  return useQuery({
    queryKey: ["session"],
    queryFn: getMe,
    retry: false,
    staleTime: 1000 * 60,
  });
}
