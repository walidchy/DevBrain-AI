import { createServer } from "node:http";
import { sensors } from "../sensors.ts";
import { MemoryLedger } from "../store/memory.ts";
import { ledgerRoutes } from "./handlers.ts";
import { createRouter } from "./router.ts";
import { SessionStore } from "./session.ts";

const port = Number(process.env.PORT ?? 4300);
const sessions = new SessionStore();
const routes = ledgerRoutes(new MemoryLedger(), sensors);

createServer(createRouter(routes, sessions)).listen(port, "127.0.0.1", () => {
  console.log("Orbit Ledger on http://127.0.0.1:" + port);
});
