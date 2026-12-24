import fs from "fs";
import path from "path";

export interface PincodeLookupResult {
  pincode: string;
  city: string;
  state: string;
  country: string;
  district: string;
}

type RawPincodeTuple = [string, string, string, string]; // [city, state, country, district]

const globalWithPincode = globalThis as typeof globalThis & {
  __pincodeMasterMap?: Record<string, RawPincodeTuple>;
};

function getPincodeMap(): Record<string, RawPincodeTuple> {
  if (!globalWithPincode.__pincodeMasterMap) {
    const filePath = path.join(process.cwd(), "lib", "pincodeMaster.json");
    const raw = fs.readFileSync(filePath, "utf-8");
    globalWithPincode.__pincodeMasterMap = JSON.parse(raw) as Record<
      string,
      RawPincodeTuple
    >;
  }
  return globalWithPincode.__pincodeMasterMap;
}

/**
 * Looks up a 6-digit Indian pincode in O(1) from cached Pincode Master data.
 */
export function lookupPincode(pincodeRaw: string): PincodeLookupResult | null {
  const cleaned = String(pincodeRaw || "").replace(/\D/g, "").trim();
  if (cleaned.length !== 6) return null;

  const map = getPincodeMap();
  const entry = map[cleaned];
  if (!entry) return null;

  return {
    pincode: cleaned,
    city: entry[0] || "",
    state: entry[1] || "",
    country: entry[2] || "India",
    district: entry[3] || "",
  };
}
