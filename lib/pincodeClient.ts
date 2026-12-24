export interface PincodeDetails {
  pincode: string;
  city: string;
  state: string;
  country: string;
  district: string;
}

const clientPincodeCache = new Map<string, PincodeDetails | null>();

/**
 * Fetches City, State, and Country for a 6-digit pincode using /api/pincodes,
 * with in-memory caching on the client.
 */
export async function fetchPincodeDetails(
  pincodeRaw: string,
  signal?: AbortSignal
): Promise<PincodeDetails | null> {
  const cleaned = String(pincodeRaw || "").replace(/\D/g, "").trim();
  if (cleaned.length !== 6) return null;

  if (clientPincodeCache.has(cleaned)) {
    return clientPincodeCache.get(cleaned) ?? null;
  }

  const res = await fetch(`/api/pincodes?pincode=${encodeURIComponent(cleaned)}`, {
    signal,
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.found) {
    clientPincodeCache.set(cleaned, null);
    return null;
  }

  const result: PincodeDetails = {
    pincode: data.pincode || cleaned,
    city: data.city || "",
    state: data.state || "",
    country: data.country || "India",
    district: data.district || "",
  };
  clientPincodeCache.set(cleaned, result);
  return result;
}
