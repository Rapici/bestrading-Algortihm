const APIFY_BASE_URL = 'https://api.apify.com/v2';

/**
 * Runs an Apify actor synchronously and returns its dataset items.
 * `actorId` can be either an actor ID or a "username/actor-name" slug.
 */
export async function runApifyActor<T = unknown>(
  actorId: string,
  token: string,
  input: Record<string, unknown>,
  timeoutSeconds = 55
): Promise<T[]> {
  const url = `${APIFY_BASE_URL}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(
    token
  )}&timeout=${timeoutSeconds}`;

  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), (timeoutSeconds + 10) * 1000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Apify actor "${actorId}" failed (${response.status}): ${body.slice(0, 300)}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [];
  } finally {
    clearTimeout(abortTimer);
  }
}
