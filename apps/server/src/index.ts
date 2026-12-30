import http from "http";
import { hostname } from "os";
import { config } from "./config";
import { isConsumerRunning, startKafka, stopKafka } from "./services/kafka";
import prismaClient from "./services/prisma";
import { pub, sub } from "./services/redis";
import SocketService from "./services/socket";

async function isHealthy() {
  if (pub.status !== "ready" || sub.status !== "ready" || !isConsumerRunning()) return false;
  try {
    await prismaClient.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

async function init() {
  const httpServer = http.createServer(async (req, res) => {
    if (req.url !== "/health") return res.writeHead(404).end();
    const ok = await isHealthy();
    res.writeHead(ok ? 200 : 503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok, instance: hostname() }));
  });

  await startKafka();

  const socketService = new SocketService();
  socketService.io.attach(httpServer);
  await socketService.initListeners();

  httpServer.listen(config.port, () => console.log(`Server listening on port ${config.port}`));

  const shutdown = async () => {
    console.log("Shutting down...");
    socketService.io.close();
    await Promise.allSettled([stopKafka(), pub.quit(), sub.quit(), prismaClient.$disconnect()]);
    process.exit(0);
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

init().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
