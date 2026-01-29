import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useStats(filters?: { year?: number; month?: number }) {
  const queryKey = [api.stats.get.path, filters?.year, filters?.month].filter(Boolean);

  return useQuery({
    queryKey,
    queryFn: async () => {
      const url = filters 
        ? `${api.stats.get.path}?${new URLSearchParams(filters as any).toString()}`
        : api.stats.get.path;

      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return api.stats.get.responses[200].parse(await res.json());
    },
  });
}
