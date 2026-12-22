import { randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import { pool } from "./db.js";

const production = process.env.NODE_ENV === "production";
const enabled = process.env.DEMO_MODE === "true";
if (production && !enabled)
  throw Error("Set DEMO_MODE=true for public deployments.");
const key = production ? "__Host-reviewflow" : "reviewflow";
const scripts = enabled
  ? [
      "migrations/001_initial.sql",
      "migrations/002_mock_alignment.sql",
      "seeds/001_seed.sql",
    ].map((name) => {
      const sql = readFileSync(resolve(__dirname, "../database", name), "utf8");
      const body = sql.match(/^BEGIN;\s*([\s\S]*?)^COMMIT;/im)?.[1];
      if (!body) throw Error("Invalid demo SQL: " + name);
      return body;
    })
  : [];
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function schema(id: string) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error("Invalid session");
  return "rf_" + id.slice(0, 40);
}
async function select(db: PoolClient, id: string) {
  await db.query("SET LOCAL search_path TO " + schema(id));
}
async function create(db: PoolClient, id: string) {
  await db.query("SELECT pg_advisory_xact_lock(73562041)");
  await db.query(
    "CREATE TABLE IF NOT EXISTS public.rf_sessions (id text PRIMARY KEY, expires timestamptz NOT NULL, writes integer NOT NULL DEFAULT 0)",
  );
  const expired = await db.query(
    "DELETE FROM public.rf_sessions WHERE expires<=now() RETURNING id",
  );
  for (const row of expired.rows)
    await db.query("DROP SCHEMA IF EXISTS " + schema(row.id) + " CASCADE");
  const count = await db.query(
    "SELECT count(*)::int AS n FROM public.rf_sessions",
  );
  if (count.rows[0].n >= 100) return false;
  await db.query(
    "INSERT INTO public.rf_sessions(id,expires) VALUES($1,now()+interval '2 hours')",
    [id],
  );
  await db.query("CREATE SCHEMA " + schema(id));
  await select(db, id);
  for (const sql of scripts) await db.query(sql);
  return true;
}
export async function inWorkspace(
  req: Request,
  res: Response,
  work: (db: PoolClient) => Promise<unknown>,
) {
  const write = req.method === "POST";
  res.set("Cache-Control", "private, no-store");
  const db = await pool.connect();
  try {
    await db.query(
      !enabled && !write
        ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY"
        : "BEGIN",
    );
    let fresh = "";
    if (enabled) {
      const token =
        req.headers.cookie
          ?.split(/;\s*/)
          .find((x) => x.startsWith(key + "="))
          ?.slice(key.length + 1) ?? "";
      const id = digest(token);
      const known =
        /^[0-9a-f]{64}$/.test(token) &&
        (await db.query("SELECT to_regclass('public.rf_sessions') as t"))
          .rows[0].t &&
        (
          await db.query(
            "SELECT writes FROM public.rf_sessions WHERE id=$1 AND expires>now() FOR UPDATE",
            [id],
          )
        ).rows[0];
      if (known) {
        if (write && known.writes >= 100) {
          await db.query("ROLLBACK");
          return res.status(429).json({ error: "Demo write limit reached." });
        }
        if (write)
          await db.query(
            "UPDATE public.rf_sessions SET writes=writes+1 WHERE id=$1",
            [id],
          );
        await select(db, id);
      } else {
        if (write) {
          await db.query("ROLLBACK");
          return res
            .status(401)
            .json({ error: "Demo expired. Reload to start again." });
        }
        fresh = randomBytes(32).toString("hex");
        if (!(await create(db, digest(fresh)))) {
          await db.query("ROLLBACK");
          return res.status(503).json({ error: "Demo busy. Try again later." });
        }
      }
    }
    const data = await work(db);
    await db.query("COMMIT");
    if (fresh)
      res.cookie(key, fresh, {
        httpOnly: true,
        secure: production,
        sameSite: "lax",
        path: "/",
        maxAge: 7200000,
      });
    if (data == null)
      return res.status(404).json({ error: "Resource not found." });
    return res.json(data);
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
