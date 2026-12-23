/**
 * Rows per INSERT statement.
 *
 * D1 rejects a statement with more than 100 bound parameters (TR-38). The
 * effective row ceiling depends on the table's column count, and Drizzle may
 * bind more parameters per row than there are declared columns — so this is a
 * deliberately conservative constant rather than something computed. Measured:
 * `fixtures` binds 13 parameters per row since M70 added its price, so 7 rows
 * is 91 and 8 would be 104. `test/db/chunk.test.ts` counts them from the built
 * statement, so the next column copied onto a fixture fails there and not in
 * the nightly materialisation.
 *
 * Chunking means a mid-way failure can leave earlier chunks written. Every
 * caller must therefore be idempotent, so a retry completes the work rather
 * than duplicating it.
 */
export const INSERT_CHUNK_SIZE = 7;

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}
