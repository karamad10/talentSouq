import { afterEach, expect, it, vi } from "vitest";
import { rpc } from "./public-rpc";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("gives up on a database that never answers, so the page still loads", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.example.com");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "key");
  const hangs = vi.fn((_url: string, init: RequestInit) =>
    new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted")))));
  vi.stubGlobal("fetch", hangs);
  expect(await rpc("get_app_status", {}, 60, 20)).toBeNull();
  expect(hangs).toHaveBeenCalledOnce();
});
