import { expect, it } from "vitest";
import { INSERT_CHUNK_SIZE } from "../../src/db/chunk.js";
import { fixtures, games } from "../../src/db/schema.js";
import { fixtureRowsFor } from "../../src/domain/materialise.js";
import { gameRow, testDb } from "../support/factories.js";

it("keeps a full chunk of fixtures under D1's 100 bound parameters", () => {
  const now = new Date("2026-08-01T00:00:00Z");
  const game = { ...gameRow({ matchPricePence: 500 }), gatedInvitesEnabled: false } as typeof games.$inferSelect;
  const rows = fixtureRowsFor(game, now, new Date("2027-08-01T00:00:00Z")).slice(0, INSERT_CHUNK_SIZE);
  expect(rows).toHaveLength(INSERT_CHUNK_SIZE);
  const { params } = testDb().insert(fixtures).values(rows).toSQL();
  expect(params).toContain(500);
  expect(params.length).toBeLessThanOrEqual(100);
});
