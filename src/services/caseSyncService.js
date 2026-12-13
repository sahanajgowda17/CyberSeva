/**
 * CYBERSEVA — Frontend-to-Backend Service Boundary
 *
 * Status: PROPOSED / NOT TESTED (Backend persistence is DEFERRED).
 * Default behavior: Local-only browser mode (`BACKEND_ENABLED = false`).
 * No live backend URLs, endpoints, auth tokens, or database schemas are
 * configured here. Replace or enable only after backend APIs are implemented
 * and verified.
 */

export const STORAGE_MODE = "local-only";
export const BACKEND_ENABLED = false;

export function getStorageStatus() {
  return {
    mode: STORAGE_MODE,
    backendEnabled: BACKEND_ENABLED,
    status: "DEFERRED"
  };
}

/**
 * PROPOSED placeholder for future backend case-draft sync.
 * Currently operates strictly in local-only mode and performs no network calls.
 */
export async function syncCaseDraft(_incident) {
  return {
    ok: true,
    mode: STORAGE_MODE,
    persistedToServer: false,
    status: "DEFERRED"
  };
}
