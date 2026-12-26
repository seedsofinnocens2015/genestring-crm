import mongoose from "mongoose";
import { Lead } from "@/models/Lead";

const COUNTER_COLLECTION = "counters";
const LEAD_COUNTER_ID = "lead_sc_unique_id";
const SC_REGEX = /^SC-(\d+)$/i;

function getCountersCollection() {
  const db = Lead.db?.db || mongoose.connection?.db;
  if (!db) {
    throw new Error("MongoDB database connection is not ready");
  }
  return db.collection(COUNTER_COLLECTION);
}

/**
 * Computes the current highest numeric SC-<number> suffix across all Lead documents.
 * Uses a covered index projection on `uniqueId` so it never misses higher IDs created out-of-order.
 */
export async function getMaxScNumericId(): Promise<number> {
  const scDocs = await Lead.find(
    { uniqueId: { $regex: SC_REGEX } },
    { _id: 0, uniqueId: 1 }
  ).lean();

  let maxNum = 0;
  for (const doc of scDocs) {
    const match = doc.uniqueId?.match(SC_REGEX);
    if (match) {
      const num = parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  return maxNum;
}

/**
 * Returns a fresh preview of the next available SC-<number> ID without reserving it.
 */
export async function previewNextUniqueId(): Promise<string> {
  const maxExisting = await getMaxScNumericId();
  let counterSeq = 0;
  try {
    const countersCol = getCountersCollection();
    const counterDoc = await countersCol.findOne({ _id: LEAD_COUNTER_ID as any });
    counterSeq = typeof counterDoc?.seq === "number" ? counterDoc.seq : 0;
  } catch {
    counterSeq = 0;
  }

  let nextNum = Math.max(maxExisting, counterSeq) + 1;
  while (await Lead.exists({ uniqueId: `SC-${nextNum}` })) {
    nextNum += 1;
  }

  return `SC-${nextNum}`;
}

/**
 * Advances the atomic counter up to at least `minSeq` (e.g. after bulk import or manual SC- entry).
 */
export async function syncUniqueIdCounter(minSeq: number): Promise<void> {
  if (!Number.isFinite(minSeq) || minSeq <= 0) return;
  const countersCol = getCountersCollection();
  await countersCol.updateOne(
    { _id: LEAD_COUNTER_ID as any },
    { $max: { seq: minSeq } },
    { upsert: true }
  );
}

/**
 * Atomically allocates a guaranteed-unique `uniqueId` for a newly created lead.
 * If `requestedUniqueId` is missing or ALREADY exists in the database (e.g. stale client cache
 * or concurrent submission), it atomically allocates the next unused `SC-<number>` ID.
 */
export async function allocateUniqueIdForNewLead(
  requestedUniqueId?: string | null
): Promise<string> {
  const trimmed = String(requestedUniqueId || "").trim();

  if (trimmed) {
    const alreadyExists = await Lead.exists({ uniqueId: trimmed });
    if (!alreadyExists) {
      const scMatch = trimmed.match(SC_REGEX);
      if (scMatch) {
        const requestedNum = parseInt(scMatch[1], 10);
        if (Number.isFinite(requestedNum) && requestedNum > 0) {
          await syncUniqueIdCounter(requestedNum);
        }
      }
      return trimmed;
    }
  }

  const maxExisting = await getMaxScNumericId();
  await syncUniqueIdCounter(maxExisting);

  const countersCol = getCountersCollection();

  // Atomically increment the counter until we obtain a free SC-<number>
  for (let attempt = 0; attempt < 50; attempt++) {
    const res = await countersCol.findOneAndUpdate(
      { _id: LEAD_COUNTER_ID as any },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" }
    );
    const seqNum = Number((res as any)?.seq ?? (res as any)?.value?.seq ?? maxExisting + 1);
    const candidate = `SC-${seqNum}`;
    const collision = await Lead.exists({ uniqueId: candidate });
    if (!collision) {
      return candidate;
    }
  }

  return `SC-${maxExisting + Date.now()}`;
}
