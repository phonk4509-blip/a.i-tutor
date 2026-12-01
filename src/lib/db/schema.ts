import { integer, sqliteTable, text, blob } from "drizzle-orm/sqlite-core";

export const conversations = sqliteTable("conversations", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  model: text("model"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export const messages = sqliteTable("messages", {
  id: text("id").primaryKey(),
  conversationId: text("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  parts: text("parts", { mode: "json" }).$type<unknown[]>().notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const mcpServers = sqliteTable("mcp_servers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  transport: text("transport").notNull(),
  command: text("command"),
  args: text("args", { mode: "json" }).$type<string[] | null>(),
  url: text("url"),
  env: text("env", { mode: "json" }).$type<Record<string, string> | null>(),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  content: text("content"),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export const chunks = sqliteTable("chunks", {
  id: text("id").primaryKey(),
  documentId: text("document_id")
    .notNull()
    .references(() => documents.id, { onDelete: "cascade" }),
  idx: integer("idx").notNull(),
  text: text("text").notNull(),
  embedding: blob("embedding", { mode: "buffer" }).$type<Buffer>().notNull(),
});

export const studentMastery = sqliteTable("student_mastery", {
  topic: text("topic").primaryKey(),
  status: text("status").notNull().default("practicing"), // 'mastered' | 'practicing' | 'needs_review'
  struggleCount: integer("struggle_count").notNull().default(0),
  quizCorrect: integer("quiz_correct").notNull().default(0),
  quizAttempts: integer("quiz_attempts").notNull().default(0),
  preferredStyle: text("preferred_style").notNull().default("mixed"), // 'analogy' | 'code' | 'visual' | 'mixed'
  lastNotes: text("last_notes"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
