import app from "./app.js";
import { pool } from "./db.js";

const port = Number(process.env.PORT || 3001);
const server = app.listen(port, "127.0.0.1", () => {
  console.log("ReviewFlow: http://127.0.0.1:" + port + "/api/requirements");
});
function stop() {
  server.close(() => { void pool.end(); });
}
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
