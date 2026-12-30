import fs from "fs";
import { Consumer, Kafka, KafkaConfig, Producer } from "kafkajs";
import { config } from "../config";
import { parseMessage, type ChatMessage } from "../message";
import { saveMessage } from "./prisma";

const { brokers, topic, groupId, ssl, caPath, saslMechanism, saslUsername, saslPassword } =
  config.kafka;

const kafkaConfig: KafkaConfig = { clientId: "chat-server", brokers };

if (ssl) {
  kafkaConfig.ssl = caPath ? { ca: [fs.readFileSync(caPath, "utf-8")] } : true;
}

if (saslMechanism) {
  kafkaConfig.sasl = {
    mechanism: saslMechanism,
    username: saslUsername ?? "",
    password: saslPassword ?? "",
  } as KafkaConfig["sasl"];
}

const kafka = new Kafka(kafkaConfig);

let producer: Producer;
let consumer: Consumer;
let consumerRunning = false;

export async function startKafka() {
  const admin = kafka.admin();
  await admin.connect();
  // One partition keeps messages in order. Does nothing if the topic exists.
  await admin.createTopics({ topics: [{ topic, numPartitions: 1 }] });
  await admin.disconnect();

  producer = kafka.producer();
  await producer.connect();

  consumer = kafka.consumer({
    groupId,
    retry: { restartOnFailure: async () => true },
  });
  consumer.on(consumer.events.GROUP_JOIN, () => (consumerRunning = true));
  consumer.on(consumer.events.CRASH, () => (consumerRunning = false));
  consumer.on(consumer.events.STOP, () => (consumerRunning = false));

  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ message }) => {
      const chatMessage = message.value && parseMessage(message.value.toString());
      if (!chatMessage) {
        console.warn("Skipping invalid Kafka message at offset", message.offset);
        return;
      }
      // If this throws, the offset is not committed and KafkaJS tries again.
      await saveMessage(chatMessage);
    },
  });
}

export async function produceMessage(message: ChatMessage) {
  await producer.send({
    topic,
    messages: [{ key: message.id, value: JSON.stringify(message) }],
  });
}

export const isConsumerRunning = () => consumerRunning;

export async function stopKafka() {
  await consumer?.disconnect();
  await producer?.disconnect();
}
