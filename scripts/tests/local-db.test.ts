import assert from "node:assert/strict";
import { assertLocalDatabases, isLocalDatabaseUrl } from "../../src/lib/local-db";

export const tests: Array<[string, () => void]> = [
  ["local hosts are local", () => {
    for (const url of ["postgresql://u:p@localhost:5432/db", "postgres://u@127.0.0.1/db", "postgresql://u:p@[::1]:5432/db"]) assert.ok(isLocalDatabaseUrl(url), url);
  }],
  ["hosted, private-network and malformed URLs are not", () => {
    for (const url of ["postgresql://u:p@db.abcdef.supabase.co:5432/postgres", "postgresql://u:p@aws-0-eu.pooler.supabase.com:6543/postgres", "postgresql://u:p@10.0.0.5/db", "postgresql://u:p@localhost.evil.example/db", "not a url", ""]) {
      assert.equal(isLocalDatabaseUrl(url), false, url);
    }
  }],
  ["every connection string that scripts or the app might use must be local", () => {
    assert.doesNotThrow(() => assertLocalDatabases({ DATABASE_URL: "postgresql://u@localhost/db", DIRECT_URL: "" }));
    assert.doesNotThrow(() => assertLocalDatabases({ DATABASE_URL: "postgresql://u@localhost/db" }));
    assert.throws(() => assertLocalDatabases({ DATABASE_URL: "postgresql://u@localhost/db", DIRECT_URL: "postgresql://u:p@db.x.supabase.co:5432/postgres" }), /DIRECT_URL/);
    assert.throws(() => assertLocalDatabases({ DATABASE_URL: "postgresql://u:p@db.x.supabase.co/postgres" }), /DATABASE_URL/);
    assert.throws(() => assertLocalDatabases({}), /DATABASE_URL/);
  }],
];
