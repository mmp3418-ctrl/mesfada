/** Strip technical jargon from error messages shown in the admin UI. */
export function friendlyError(
  error: unknown,
  fallback: string,
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : ''

  if (!raw.trim()) return fallback

  const blocked =
    /supabase|postgres|postgrest|rls|bucket|storage\.objects|jwt|api key|openapi|schema cache|pgrst/i

  if (blocked.test(raw)) return fallback
  return raw
}
