/**
 * Persisted designs are enveloped so future model migrations do not silently
 * change existing customer projects. Version 0 records remain readable.
 */
export const PROJECT_SCHEMA_VERSION = 1;

export type StoredProject<T> = { version: number; data: T };

export function serializeProject<T>(data: T): StoredProject<T> {
  return { version: PROJECT_SCHEMA_VERSION, data };
}

export function deserializeProject<T>(value: unknown): StoredProject<T> {
  if (value && typeof value === "object" && "version" in value && "data" in value) {
    const record = value as { version: unknown; data: T };
    if (typeof record.version === "number" && Number.isInteger(record.version) && record.version >= 1) {
      return { version: record.version, data: record.data };
    }
  }
  return { version: 0, data: value as T };
}
