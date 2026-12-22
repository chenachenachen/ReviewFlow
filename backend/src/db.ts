import "dotenv/config";
import { Pool } from "pg";

export const pool = new Pool({
  ...(process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.PGHOST || "/tmp",
        database: process.env.PGDATABASE || "reviewflow_dev",
      }),
  connectionTimeoutMillis: 5000,
  max: 5,
});

pool.on("error", (error) => console.error("Idle database connection:", error.message));
