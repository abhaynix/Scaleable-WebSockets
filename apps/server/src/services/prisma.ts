import { PrismaClient } from "@prisma/client";
import type { ChatMessage } from "../message";

const prismaClient = new PrismaClient({ log: ["warn", "error"] });

/** Saving the same message twice is harmless, because Kafka may deliver it again. */
export async function saveMessage({ id, username, text, createdAt }: ChatMessage) {
  await prismaClient.message.createMany({
    data: [{ id, username, text, createdAt: new Date(createdAt) }],
    skipDuplicates: true,
  });
}

export async function recentMessages(limit = 50): Promise<ChatMessage[]> {
  const rows = await prismaClient.message.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows
    .reverse()
    .map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

export default prismaClient;
