import app from "./app.js";
import { pool } from "./db.js";

const port = Number(process.env.PORT || 3001);
const production = process.env.NODE_ENV === "production";
if (production && !process.env.DATABASE_URL) throw Error("DATABASE_URL is required");
const host = production ? "0.0.0.0" : "127.0.0.1";
const server = app.listen(port, host, () => {
  console.log("ReviewFlow: http://" + host + ":" + port + "/api/requirements");
});
function stop() {
  server.close(() => { void pool.end(); });
}
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
