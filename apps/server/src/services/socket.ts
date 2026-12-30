import { Server, type Socket } from "socket.io";
import { createMessage, type ChatMessage } from "../message";
import { createRateLimiter } from "../rate-limit";
import { produceMessage } from "./kafka";
import { recentMessages } from "./prisma";
import { pub, sub } from "./redis";

const CHANNEL = "MESSAGES";

type SendReply = { ok: true } | { ok: false; error: string };
type HistoryReply = { ok: true; messages: ChatMessage[] } | { ok: false; error: string };

class SocketService {
  private _io = new Server({
    transports: ["websocket"], // no sticky sessions needed behind a load balancer
    maxHttpBufferSize: 16 * 1024,
    serveClient: false,
  });

  public async initListeners() {
    sub.on("message", (channel, message) => {
      if (channel !== CHANNEL) return;
      // Only deliver to this server's clients. Saving is done by the sending server.
      this._io.emit("message", message);
    });
    await sub.subscribe(CHANNEL);

    this._io.on("connection", (socket) => this.handleSocket(socket));
  }

  private handleSocket(socket: Socket) {
    const allowMessage = createRateLimiter(10, 5000);
    const allowHistory = createRateLimiter(5, 10000);

    socket.on("event:message", async (payload: unknown, ack?: unknown) => {
      const reply = (r: SendReply) => typeof ack === "function" && ack(r);

      if (!allowMessage()) return reply({ ok: false, error: "You are sending too fast" });
      const message = createMessage(payload);
      if (typeof message === "string") return reply({ ok: false, error: message });

      try {
        await produceMessage(message); // first make sure it will be saved
      } catch (err) {
        console.error("Kafka produce failed:", err);
        return reply({ ok: false, error: "Could not send, please try again" });
      }

      try {
        await pub.publish(CHANNEL, JSON.stringify(message));
      } catch (err) {
        console.error("Redis publish failed (message is still saved):", err);
      }
      reply({ ok: true });
    });

    socket.on("event:history", async (ack?: unknown) => {
      if (typeof ack !== "function") return;
      const reply = (r: HistoryReply) => ack(r);

      if (!allowHistory()) return reply({ ok: false, error: "Too many requests" });
      try {
        reply({ ok: true, messages: await recentMessages() });
      } catch (err) {
        console.error("History query failed:", err);
        reply({ ok: false, error: "Could not load history" });
      }
    });
  }

  get io() {
    return this._io;
  }
}

export default SocketService;
