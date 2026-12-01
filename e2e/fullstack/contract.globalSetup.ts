/**
 * Contract suite setup: refuse any base URL that is not `localhost` (tests create and delete data, invite a user and
 * inject server faults, so production must never be the target), then run the F-14 checks unchanged.
 */
import f14GlobalSetup from './globalSetup';
import { readBaseUrl } from './env';

export default async function contractGlobalSetup(): Promise<void> {
  const base = readBaseUrl();
  const host = new URL(base).hostname;

  if (host !== 'localhost') {
    throw new Error(
      `contract suite: E2E_FULLSTACK_BASE_URL must be on localhost, got "${base}" (e2e/fullstack/README.md)`,
    );
  }
  await f14GlobalSetup();
}
