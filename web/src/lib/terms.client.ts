import { getLocalStorageValue, setLocalStorageValue } from "@/lib/local-storage.client";

export const TERMS_VERSION = "v1.1";

const TERMS_ACCEPTANCE_KEY = "artex.terms.accepted";

export function hasAcceptedCurrentTerms(): boolean {
  return getLocalStorageValue(TERMS_ACCEPTANCE_KEY) === TERMS_VERSION;
}

export function acceptCurrentTerms(): void {
  setLocalStorageValue(TERMS_ACCEPTANCE_KEY, TERMS_VERSION);
}
