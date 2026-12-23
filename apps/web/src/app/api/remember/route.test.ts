import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { POST } from "./route";

const send = (cookie: string) =>
  POST(new NextRequest("https://talentsouq.it.com/api/remember", { method: "POST", headers: { cookie } })).headers.getSetCookie();

it("sends the visitor's choices back for a year", () => {
  const set = send("ts-locale=ar; ts-theme=dark; ts-consent=v1.a0.m0");
  expect(set).toHaveLength(3);
  for (const cookie of set) expect(cookie).toMatch(/Max-Age=31536000.*Secure/i);
});

it("ignores anything else, and values that make no sense", () => {
  expect(send("ts-locale=xx; ts-theme=pink; ts-consent=yes; sb-token=secret")).toEqual([]);
});
