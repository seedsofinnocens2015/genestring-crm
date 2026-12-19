// Global In-Memory Cache & Invalidation Registry
// Used across API routes to serve repeated reads in ~1ms and bust caches immediately on writes.

interface CacheEntry {
  data: any;
  timestamp: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __crm_dashboard_cache: Map<string, CacheEntry> | undefined;
  // eslint-disable-next-line no-var
  var __crm_dashboard_raw_leads_cache: Map<string, CacheEntry> | undefined;
  // eslint-disable-next-line no-var
  var __crm_leads_cache: Map<string, CacheEntry> | undefined;
  // eslint-disable-next-line no-var
  var __crm_members_cache: CacheEntry | undefined;
  // eslint-disable-next-line no-var
  var __crm_form_config_cache: CacheEntry | undefined;
  // eslint-disable-next-line no-var
  var __crm_last_invalidation_ts: number | undefined;
}

if (!global.__crm_dashboard_cache) {
  global.__crm_dashboard_cache = new Map();
}
if (!global.__crm_dashboard_raw_leads_cache) {
  global.__crm_dashboard_raw_leads_cache = new Map();
}
if (!global.__crm_leads_cache) {
  global.__crm_leads_cache = new Map();
}
if (!global.__crm_last_invalidation_ts) {
  global.__crm_last_invalidation_ts = Date.now();
}

export function getDashboardCache(): Map<string, CacheEntry> {
  return global.__crm_dashboard_cache!;
}

export function getDashboardRawLeadsCache(): Map<string, CacheEntry> {
  return global.__crm_dashboard_raw_leads_cache!;
}

export function getLeadsServerCache(): Map<string, CacheEntry> {
  return global.__crm_leads_cache!;
}

export function getMembersServerCache(): CacheEntry | undefined {
  return global.__crm_members_cache;
}

export function setMembersServerCache(data: any): void {
  global.__crm_members_cache = { data, timestamp: Date.now() };
}

export function invalidateMembersServerCache(): void {
  global.__crm_members_cache = undefined;
}

export function getFormConfigServerCache(): CacheEntry | undefined {
  return global.__crm_form_config_cache;
}

export function setFormConfigServerCache(data: any): void {
  global.__crm_form_config_cache = { data, timestamp: Date.now() };
}

export function invalidateFormConfigServerCache(): void {
  global.__crm_form_config_cache = undefined;
}

export function getLastInvalidationTimestamp(): number {
  return global.__crm_last_invalidation_ts || 0;
}

/**
 * Call this function whenever a lead is created, edited, deleted, merged, or bulk-updated.
 * Immediately purges in-memory cached dashboard stats, raw leads snapshots, and leads table caches.
 */
export function invalidateDashboardCache(): void {
  try {
    global.__crm_last_invalidation_ts = Date.now();
    global.__crm_dashboard_cache?.clear();
    global.__crm_dashboard_raw_leads_cache?.clear();
    global.__crm_leads_cache?.clear();
  } catch (err) {
    console.error("Cache invalidation error:", err);
  }
}
