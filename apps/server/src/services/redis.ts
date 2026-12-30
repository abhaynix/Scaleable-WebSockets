import Redis from "ioredis";
import { config } from "../config";

// A subscribed Redis connection cannot publish, so two connections are needed.
export const pub = new Redis(config.redisUrl);
export const sub = new Redis(config.redisUrl);

pub.on("error", (err) => console.error("Redis (pub):", err.message));
sub.on("error", (err) => console.error("Redis (sub):", err.message));
