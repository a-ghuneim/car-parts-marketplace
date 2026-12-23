import type { CookieOptions } from "express";
import { env } from "./env.js";

export const sessionCookieName = "partline_session";

// Login and logout use the same options so the browser clears the correct cookie.
export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api",
};
