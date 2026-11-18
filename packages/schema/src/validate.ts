import type { z } from 'zod';

export interface DataSource {
  slug: string;
  /** File name within `content/restaurants/<slug>/`, e.g. `menu.json`. */
  file: string;
}

export interface FieldIssue {
  /** Dotted path to the bad field, e.g. `sections.0.items.3.priceCents`. */
  field: string;
  message: string;
}

/** Thrown when external data fails its schema; names the slug, file and fields (constitution §6.2). */
export class DataValidationError extends Error {
  override readonly name = 'DataValidationError';

  constructor(
    readonly source: DataSource,
    readonly issues: FieldIssue[],
  ) {
    super(
      `${source.slug}/${source.file} is invalid:\n` +
        issues.map((i) => `  - ${i.field || '(root)'}: ${i.message}`).join('\n'),
    );
  }
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: DataValidationError };

/** Validates without throwing, so batch jobs can report every bad row and keep going (US-1 AC2). */
export function validate<S extends z.ZodType>(
  schema: S,
  data: unknown,
  source: DataSource,
): ValidationResult<z.output<S>> {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };
  const issues = result.error.issues.map((issue) => ({
    field: issue.path.map(String).join('.'),
    message: issue.message,
  }));
  return { ok: false, error: new DataValidationError(source, issues) };
}

/** Validates and throws a `DataValidationError` on failure, for build steps that must stop. */
export function parseOrThrow<S extends z.ZodType>(
  schema: S,
  data: unknown,
  source: DataSource,
): z.output<S> {
  const result = validate(schema, data, source);
  if (!result.ok) throw result.error;
  return result.data;
}
