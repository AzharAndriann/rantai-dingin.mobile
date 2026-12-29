// Log selected error fields only; never dump request configs, headers, or push tokens.
export function pushFailureDetails(failure: unknown): string {
  if (!(failure instanceof Error)) return 'Kegagalan push tanpa detail Error.';
  const redact = (value: string) =>
    value
      .replace(/Bearer\s+[^\s"',}]+/gi, 'Bearer [REDACTED]')
      .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[REDACTED JWT]')
      .replace(/((?:token|password|api_key|authorization)["\s:=]+)[^\s,}"']+/gi, '$1[REDACTED]');
  return redact(failure.stack || failure.message).slice(0, 12000);
}
export function logPushFailure(stage: string, failure: unknown) {
  console.warn('[SegarLautPush] ' + stage + '\n' + pushFailureDetails(failure));
}
