export interface ManagedRecord {
  id: string;
  createdAtISO?: string;
  updatedAt?: string;
}

export interface CollectionReadResult<T> {
  value: T[];
  error: Error | null;
}

export function readCollection<T>(
  key: string,
  fallback: T[],
  isRecord: (value: unknown) => value is T
): CollectionReadResult<T> {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return { value: fallback, error: null };

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isRecord)) {
      return {
        value: fallback,
        error: new Error(`Saved data for "${key}" is invalid. Default examples were loaded.`),
      };
    }

    return { value: parsed, error: null };
  } catch (error) {
    return {
      value: fallback,
      error:
        error instanceof Error
          ? error
          : new Error(`Unable to read saved data for "${key}".`),
    };
  }
}

export function writeCollection<T>(key: string, value: T[]): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function makeRecordId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export function createRecord<T extends ManagedRecord>(
  records: T[],
  record: Omit<T, keyof ManagedRecord> & Partial<Pick<T, "id">>
): T[] {
  const now = new Date().toISOString();
  const created = {
    ...record,
    id: record.id ?? makeRecordId("record"),
    createdAtISO: now,
    updatedAt: now,
  } as T;
  return [created, ...records];
}

export function updateRecord<T extends ManagedRecord>(
  records: T[],
  id: string,
  patch: Partial<Omit<T, "id" | "createdAtISO">>
): T[] {
  return records.map((record) =>
    record.id === id
      ? { ...record, ...patch, id: record.id, createdAtISO: record.createdAtISO, updatedAt: new Date().toISOString() }
      : record
  );
}

export function duplicateRecord<T extends ManagedRecord>(
  records: T[],
  id: string,
  overrides: Partial<Omit<T, "id" | "createdAtISO" | "updatedAt">> = {}
): T[] {
  const record = records.find((item) => item.id === id);
  if (!record) return records;
  return createRecord(records, {
    ...record,
    ...overrides,
    id: undefined,
  } as Omit<T, keyof ManagedRecord> & Partial<Pick<T, "id">>);
}

export function deleteRecord<T extends ManagedRecord>(records: T[], id: string): T[] {
  return records.filter((record) => record.id !== id);
}
