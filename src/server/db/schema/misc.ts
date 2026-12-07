import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { customers } from "./customers";

export const subscriberStatus = pgEnum("subscriber_status", ["pending", "confirmed", "unsubscribed"]);
export const emailStatus = pgEnum("email_status", ["simulated", "sent", "failed"]);
export const assistantMode = pgEnum("assistant_mode", ["ai", "guided"]);
export const messageRole = pgEnum("message_role", ["user", "assistant", "tool"]);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    email: text().notNull(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    status: subscriberStatus().notNull().default("pending"),
    confirmTokenHash: text("confirm_token_hash").unique(),
    // cuándo se mandó el último enlace de confirmación (caduca a las 48 h)
    confirmSentAt: timestamp("confirm_sent_at", { withTimezone: true }),
    // slugs de categoría que le interesan; vacío = todo
    interests: text().array().notNull().default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("subscribers_email_idx").on(sql`lower(${t.email})`)],
);

// Registro de correos. Sin proveedor configurado se quedan en "simulated" y se ven en el panel.
export const outboundEmails = pgTable(
  "outbound_emails",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    toEmail: text("to_email").notNull(),
    template: text().notNull(),
    subject: text().notNull(),
    status: emailStatus().notNull(),
    providerId: text("provider_id"),
    error: text(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("outbound_emails_created_idx").on(t.createdAt)],
);

export const assistantConversations = pgTable(
  "assistant_conversations",
  {
    id: uuid().primaryKey().defaultRandom(),
    // hash de la IP con sal: sirve para el límite de peticiones, no para identificar a nadie
    clientHash: text("client_hash").notNull(),
    mode: assistantMode().notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("conversations_last_idx").on(t.lastMessageAt)],
);

export const assistantMessages = pgTable(
  "assistant_messages",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => assistantConversations.id, { onDelete: "cascade" }),
    role: messageRole().notNull(),
    // se guarda ya limpio de correos, teléfonos y códigos de acceso
    content: text().notNull(),
    toolName: text("tool_name"),
    toolInput: jsonb("tool_input"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId, t.createdAt)],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text().notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    hits: integer().notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
