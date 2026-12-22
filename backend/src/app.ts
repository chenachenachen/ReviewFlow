import { resolve } from "node:path";
import workspace from "./routes/workspace.js";
import express, { type ErrorRequestHandler } from "express";
import { pool } from "./db.js";
import requirements from "./routes/requirements.js";

const app = express();
app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(resolve(__dirname, "../../frontend/dist")));
  // Bound aggregate demo traffic per process, without retaining IP addresses.
  let minute = 0;
  let requests = 0;
  app.use("/api", (req, res, next) => {
    if (req.path === "/health") return next();
    const now = Math.floor(Date.now() / 60000);
    if (minute !== now) {
      minute = now;
      requests = 0;
    }
    if (++requests > 300) {
      res.status(429).json({ error: "Demo busy. Try again in a minute." });
      return;
    }
    next();
  });
}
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
