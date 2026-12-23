import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import journal from "../../drizzle/meta/_journal.json";

let database: DatabaseSync | undefined;

function openDatabase() {
  if (database) return database;
  const directory = process.env.FURNECTO_DATA_DIR;
  if (!directory || !isAbsolute(directory)) {
    throw new Error("FURNECTO_DATA_DIR must point to a private persistent directory.");
  }

  const connection = new DatabaseSync(join(directory, "furnecto.sqlite"));
  try {
    connection.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = OFF;");
    transaction(connection, () => {
      connection.exec(`
        CREATE TABLE IF NOT EXISTS hostinger_migrations (tag TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS hostinger_media (
          key TEXT PRIMARY KEY, content BLOB NOT NULL, content_type TEXT
        );
      `);
      const applied = connection.prepare("SELECT 1 FROM hostinger_migrations WHERE tag = ?");
      const record = connection.prepare("INSERT INTO hostinger_migrations (tag) VALUES (?)");
      for (const { tag } of journal.entries) {
        if (applied.get(tag)) continue;
        connection.exec(readFileSync(join(process.cwd(), "drizzle", tag + ".sql"), "utf8"));
        record.run(tag);
      }
      if (connection.prepare("PRAGMA foreign_key_check").get()) {
        throw new Error("SQLite migrations left invalid foreign keys.");
      }
    });
    connection.exec("PRAGMA foreign_keys = ON;");
    database = connection;
    return connection;
  } catch (error) {
    connection.close();
    throw error;
  }
}

function transaction<T>(connection: DatabaseSync, operation: () => T): T {
  connection.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    connection.exec("COMMIT");
    return result;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

class Statement {
  constructor(
    private readonly sql: string,
    private readonly parameters: SQLInputValue[] = [],
  ) {}

  bind(...parameters: SQLInputValue[]) {
    return new Statement(this.sql, parameters);
  }

  async first<T = Record<string, unknown>>() {
    return (openDatabase().prepare(this.sql).get(...this.parameters) as T | undefined) ?? null;
  }

  async all<T = Record<string, unknown>>() {
    const results = openDatabase().prepare(this.sql).all(...this.parameters) as T[];
    return { success: true, results, meta: { changes: 0 } };
  }

  async run() {
    return this.execute(openDatabase());
  }

  execute<T>(connection: DatabaseSync) {
    const statement = connection.prepare(this.sql);
    const result = statement.run(...this.parameters);
    const changes = Number(result.changes);
    return { success: true, results: [] as T[], meta: { changes } };
  }
}

const DB = {
  prepare(sql: string) {
    return new Statement(sql);
  },
  async batch(statements: Statement[]) {
    const connection = openDatabase();
    return transaction(connection, () => statements.map(statement => statement.execute(connection)));
  },
};

const MEDIA = {
  async put(key: string, content: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }) {
    openDatabase().prepare(`
      INSERT INTO hostinger_media (key, content, content_type) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET content = excluded.content, content_type = excluded.content_type
    `).run(key, content instanceof Uint8Array ? content : new Uint8Array(content), options?.httpMetadata?.contentType ?? null);
  },

  async get(key: string) {
    const row = openDatabase().prepare("SELECT content, content_type FROM hostinger_media WHERE key = ?")
      .get(key) as { content: Uint8Array; content_type: string | null } | undefined;
    if (!row) return null;
    return {
      body: new Blob([Uint8Array.from(row.content)]).stream(),
      writeHttpMetadata(headers: Headers) {
        if (row.content_type) headers.set("content-type", row.content_type);
      },
    };
  },

  async delete(key: string) {
    openDatabase().prepare("DELETE FROM hostinger_media WHERE key = ?").run(key);
  },
};

export const env = { DB, MEDIA };
