function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT || 8000),
  redisUrl: required("REDIS_URL"),
  kafka: {
    brokers: required("KAFKA_BROKERS").split(","),
    topic: process.env.KAFKA_TOPIC || "MESSAGES",
    groupId: process.env.KAFKA_GROUP_ID || "chat-db-writer",
    // Only needed for hosted Kafka. The bundled Docker Kafka uses none of these.
    ssl: process.env.KAFKA_SSL === "true",
    caPath: process.env.KAFKA_CA_PATH,
    saslMechanism: process.env.KAFKA_SASL_MECHANISM,
    saslUsername: process.env.KAFKA_SASL_USERNAME,
    saslPassword: process.env.KAFKA_SASL_PASSWORD,
  },
};

required("DATABASE_URL"); // read by Prisma itself
