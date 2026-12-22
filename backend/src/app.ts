import workspace from "./routes/workspace.js";
import express, { type ErrorRequestHandler } from "express";
import { pool } from "./db.js";
import requirements from "./routes/requirements.js";

const app = express();
app.disable("x-powered-by");
app.use("/api", workspace);
app.get("/api/health", async (_req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    next(error);
  }
});
app.use("/api/requirements", requirements);
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});
const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.status === 400 || err.status === 413) {
    res.status(err.status).json({ error: "Invalid request body." });
    return;
  }
  console.error("Database query failed:", err.message);
  res
    .status(500)
    .json({ error: "Database query failed. Check the backend terminal." });
};
app.use(handleError);
export default app;
