import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

test("cookie authentication protects writes and supports logout", async context => {
  // These requests can be checked without connecting to PostgreSQL.
  const frontendOrigin = "https://marketplace.example.test";
  Object.assign(process.env, {
    NODE_ENV: "production",
    JWT_SECRET: "cookie-test-key-used-only-for-this-test",
    CORS_ALLOWED_ORIGINS: frontendOrigin,
    DB_HOST: "127.0.0.1",
    DB_PORT: "5432",
    POSTGRES_USER: "unused",
    POSTGRES_PASSWORD: "unused",
    POSTGRES_DB: "unused",
    DB_SSL: "false",
    API_RATE_LIMIT: "120",
  });

  const { default: app } = await import("../dist/app.js");
  const { default: db } = await import("../dist/config/database.js");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  context.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await db.destroy();
  });

  const authUrl = `http://127.0.0.1:${server.address().port}/api/auth`;
  const request = (path, options) => fetch(`${authUrl}${path}`, options);

  for (const path of ["/login", "/register", "/logout"]) {
    const response = await request(path, { method: "POST" });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "CSRF_REQUIRED");
  }

  const currentUser = await request("/me");
  assert.equal(currentUser.status, 401);
  assert.equal(currentUser.headers.get("Cache-Control"), "no-store");
  assert.equal((await currentUser.json()).error.code, "AUTH_REQUIRED");

  const logout = await request("/logout", {
    method: "POST",
    headers: { "X-CSRF-Protection": "1" },
  });
  assert.equal(logout.status, 204);
  const clearedCookie = logout.headers.get("Set-Cookie");
  assert.match(clearedCookie, /^partline_session=;/);
  assert.match(clearedCookie, /; Path=\/api\b/);
  assert.match(clearedCookie, /; Expires=Thu, 01 Jan 1970/);
  assert.match(clearedCookie, /; HttpOnly/);
  assert.match(clearedCookie, /; Secure/);
  assert.match(clearedCookie, /; SameSite=Lax/);

  function preflight(origin) {
    return request("/logout", {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "x-csrf-protection",
      },
    });
  }

  const allowed = await preflight(frontendOrigin);
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), frontendOrigin);
  assert.equal(allowed.headers.get("Access-Control-Allow-Credentials"), "true");
  assert.equal(allowed.headers.get("Access-Control-Allow-Headers"), "x-csrf-protection");

  const disallowed = await preflight("https://other.example.test");
  assert.equal(disallowed.headers.get("Access-Control-Allow-Origin"), null);
});
