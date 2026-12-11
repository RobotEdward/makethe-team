import { env } from "cloudflare:test";
import type { BetterAuthOptions } from "better-auth";
import { isNotNull } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { createAuth } from "../../src/auth/factory.js";
import { AUTH_API_PREFIX } from "../../src/auth/paths.js";
import { getDb } from "../../src/db/client.js";
import { account, user } from "../../src/db/schema.js";
import { resetDatabase } from "../support/factories.js";
import { ALLOWED, ORIGIN, bindings, signIn } from "../support/sign-in.js";

/**
 * `account.password` exists only because better-auth 1.7 refuses to start
 * without it. Before that, its absence was the guard: the adapter threw on
 * any attempt to write a password. These tests are the guard now (TR-16).
 */
describe("account.password stays empty (TR-16)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("leaves the email/password provider unconfigured", () => {
    const auth = createAuth(env, getDb(env.DB), new Date("2026-12-11T09:00:00Z"));
    // The inferred options type has no `emailAndPassword` key at all, so it
    // has to be read through the library's general options type.
    const options: BetterAuthOptions = auth.options;
    expect(options.emailAndPassword).toBeUndefined();
  });

  it("refuses password sign-up and sign-in, and stores no password", async () => {
    const app = createApp();
    for (const path of ["/sign-up/email", "/sign-in/email"]) {
      const response = await app.fetch(
        new Request(`${ORIGIN}${AUTH_API_PREFIX}${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: ORIGIN },
          body: JSON.stringify({ email: ALLOWED, password: "correct horse battery", name: "x" }),
        }),
        bindings(),
      );
      expect(response.status, path).toBeGreaterThanOrEqual(400);
    }
    expect(await getDb(env.DB).select().from(account).where(isNotNull(account.password))).toEqual([]);
  });

  it("stores no password through a real magic-link sign-in", async () => {
    // Magic link creates a `user` row and no `account` row, so the user row is
    // what proves the sign-in ran; without it the last assertion is vacuous.
    await signIn();
    const db = getDb(env.DB);
    expect(await db.select().from(user), "sign-in must have created a user").toHaveLength(1);
    expect(await db.select().from(account).where(isNotNull(account.password))).toEqual([]);
  });
});
