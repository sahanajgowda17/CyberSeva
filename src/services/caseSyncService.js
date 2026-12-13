/**
 * CYBERSEVA — Frontend-to-Backend Service Boundary
 *
 * Persists case drafts to the local Node server (`/api/cases`) when available
 * and falls back gracefully to local-only `sessionStorage` if unreachable.
 */

import { STORAGE_KEY } from "../core/incidentState.js";

export const STORAGE_MODE = "hybrid-local-json";
export const BACKEND_ENABLED = true;

export function getStorageStatus() {
  return {
    mode: STORAGE_MODE,
    backendEnabled: BACKEND_ENABLED,
    status: "IMPLEMENTED"
  };
}

function saveToSessionFallback(incident) {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ incident, companionSynced: true })
      );
    }
  } catch {
    // ignore storage errors
  }
}

export async function saveCaseDraft(incident, caseId = null) {
  const cleanId = typeof caseId === "string" ? caseId.trim().toUpperCase() : "";
  const url = cleanId ? `/api/cases/${encodeURIComponent(cleanId)}` : "/api/cases";
  const method = cleanId ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ incident })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        mode: "local-only",
        persistedToServer: false,
        error: data.error || `Server returned ${res.status}`
      };
    }
    saveToSessionFallback(incident);
    return {
      ok: true,
      mode: "local-json",
      persistedToServer: true,
      caseId: data.caseId,
      updatedAt: data.updatedAt
    };
  } catch {
    saveToSessionFallback(incident);
    return {
      ok: true,
      mode: "local-only",
      persistedToServer: false,
      caseId: cleanId || null,
      fallback: true
    };
  }
}

export async function loadCaseDraft(caseId) {
  const cleanId = typeof caseId === "string" ? caseId.trim().toUpperCase() : "";
  if (!cleanId) {
    return { ok: false, error: "Enter a Case ID (e.g. CS-XXXX)" };
  }
  try {
    const res = await fetch(`/api/cases/${encodeURIComponent(cleanId)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok || !data.incident) {
      return {
        ok: false,
        error: data.error || "Case not found"
      };
    }
    saveToSessionFallback(data.incident);
    return {
      ok: true,
      mode: "local-json",
      persistedToServer: true,
      caseId: data.caseId,
      updatedAt: data.updatedAt,
      incident: data.incident
    };
  } catch {
    return {
      ok: false,
      mode: "local-only",
      error: "Backend unreachable; continuing in local-only mode."
    };
  }
}

export async function deleteCaseDraft(caseId) {
  const cleanId = typeof caseId === "string" ? caseId.trim().toUpperCase() : "";
  if (!cleanId) {
    return { ok: false, error: "No saved Case ID" };
  }
  try {
    const res = await fetch(`/api/cases/${encodeURIComponent(cleanId)}`, {
      method: "DELETE"
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || "Failed to delete case"
      };
    }
    return { ok: true, deleted: true };
  } catch {
    return {
      ok: false,
      error: "Backend unreachable; local session remains intact."
    };
  }
}

export async function syncCaseDraft(incident, caseId = null) {
  return saveCaseDraft(incident, caseId);
}
