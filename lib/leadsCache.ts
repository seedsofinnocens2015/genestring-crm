// Global client-side cache & prefetch registry across CRM tabs
// Keeps auth user, leads, dashboard stats, members, and form config instantly
// available in memory so switching between tabs opens with 0ms spinner delay.

interface LeadsCacheEntry {
  leads: any[];
  nextUniqueId?: string;
  timestamp: number;
}

const memoryCache = new Map<string, LeadsCacheEntry>();
const singleLeadCache = new Map<string, { lead: any; timestamp: number }>();
const dashboardStatsCache = new Map<string, { data: any; timestamp: number }>();

let authUserCache: { user: any; timestamp: number } | null = null;
let membersCache: { members: any[]; timestamp: number } | null = null;
let formConfigCache: { config: any; timestamp: number } | null = null;

const inflightPrefetches = new Map<string, Promise<any>>();

const CACHE_TTL = 3 * 60 * 1000; // 3 minutes fresh cache
const AUTH_CACHE_TTL = 2 * 60 * 1000; // 2 minutes fresh auth cache
const FORM_CONFIG_TTL = 5 * 60 * 1000; // 5 minutes fresh form config cache

// ── Auth User Cache ──────────────────────────────────────────────────────────
export function getCachedAuthUser(): any | null {
  if (!authUserCache) return null;
  if (Date.now() - authUserCache.timestamp < AUTH_CACHE_TTL) {
    return authUserCache.user;
  }
  return null;
}

export function setCachedAuthUser(user: any) {
  if (!user) return;
  authUserCache = { user, timestamp: Date.now() };
}

export function clearAuthCache() {
  authUserCache = null;
}

// ── Leads List Cache ─────────────────────────────────────────────────────────
export function getCachedLeads(roleOrKey: string): { leads: any[]; nextUniqueId?: string } | null {
  const entry = memoryCache.get(roleOrKey);
  if (!entry) return null;
  if (Date.now() - entry.timestamp < CACHE_TTL) {
    return { leads: entry.leads, nextUniqueId: entry.nextUniqueId };
  }
  return null;
}

export function setCachedLeads(roleOrKey: string, leads: any[], nextUniqueId?: string) {
  memoryCache.set(roleOrKey, {
    leads,
    nextUniqueId,
    timestamp: Date.now(),
  });
}

export function invalidateLeadsCache(roleOrKey?: string) {
  if (roleOrKey) {
    memoryCache.delete(roleOrKey);
  } else {
    memoryCache.clear();
  }
}

// ── Single Lead Detail Cache ─────────────────────────────────────────────────
export function getCachedLeadDetail(leadId: string): any | null {
  const entry = singleLeadCache.get(leadId);
  if (!entry) return null;
  if (Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.lead;
  }
  return null;
}

export function setCachedLeadDetail(leadId: string, lead: any) {
  singleLeadCache.set(leadId, {
    lead,
    timestamp: Date.now(),
  });
}

export function updateCachedLead(updatedLead: any, routeLeadId?: string) {
  if (!updatedLead) return;
  const now = Date.now();
  const keys = new Set<string>();
  if (routeLeadId) keys.add(routeLeadId);
  if (updatedLead.uniqueId) keys.add(String(updatedLead.uniqueId));
  if (updatedLead._id) keys.add(String(updatedLead._id));

  for (const key of keys) {
    singleLeadCache.set(key, { lead: updatedLead, timestamp: now });
  }

  for (const [cacheKey, entry] of memoryCache.entries()) {
    const idx = entry.leads.findIndex(
      (l) =>
        (updatedLead._id && String(l._id) === String(updatedLead._id)) ||
        (updatedLead.uniqueId && l.uniqueId === updatedLead.uniqueId)
    );
    if (idx !== -1) {
      const nextLeads = [...entry.leads];
      nextLeads[idx] = { ...nextLeads[idx], ...updatedLead };
      memoryCache.set(cacheKey, {
        ...entry,
        leads: nextLeads,
        timestamp: now,
      });
    }
  }
  dashboardStatsCache.clear();
}

// ── Dashboard Stats Cache ────────────────────────────────────────────────────
export function getCachedDashboardStats(key: string): any | null {
  const entry = dashboardStatsCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.data;
  }
  return null;
}

export function setCachedDashboardStats(key: string, data: any) {
  dashboardStatsCache.set(key, { data, timestamp: Date.now() });
}

export function invalidateDashboardStatsClientCache() {
  dashboardStatsCache.clear();
}

// ── Members Cache ────────────────────────────────────────────────────────────
export function getCachedMembers(): any[] | null {
  if (!membersCache) return null;
  if (Date.now() - membersCache.timestamp < CACHE_TTL) {
    return membersCache.members;
  }
  return null;
}

export function setCachedMembers(members: any[]) {
  membersCache = { members, timestamp: Date.now() };
}

export function invalidateMembersClientCache() {
  membersCache = null;
}

// ── Form Config Cache ────────────────────────────────────────────────────────
export function getCachedFormConfig(): any | null {
  if (!formConfigCache) return null;
  if (Date.now() - formConfigCache.timestamp < FORM_CONFIG_TTL) {
    return formConfigCache.config;
  }
  return null;
}

export function setCachedFormConfig(config: any) {
  if (!config) return;
  formConfigCache = { config, timestamp: Date.now() };
}

export function invalidateFormConfigClientCache() {
  formConfigCache = null;
}

// ── Clear all caches (e.g. on logout) ────────────────────────────────────────
export function clearAllCrmCache() {
  authUserCache = null;
  membersCache = null;
  formConfigCache = null;
  memoryCache.clear();
  singleLeadCache.clear();
  dashboardStatsCache.clear();
  inflightPrefetches.clear();
}

// ── Deduped Prefetching for Sidebar Tabs ─────────────────────────────────────
function dedupedFetch(key: string, fetcher: () => Promise<void>) {
  if (inflightPrefetches.has(key)) return;
  const p = fetcher().finally(() => {
    inflightPrefetches.delete(key);
  });
  inflightPrefetches.set(key, p);
}

export function prefetchTabResources(href: string) {
  if (typeof window === "undefined") return;

  if (!getCachedAuthUser()) {
    dedupedFetch("auth_me", async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const d = await res.json();
          if (d.user) setCachedAuthUser(d.user);
        }
      } catch {
        // ignore prefetch failure
      }
    });
  }

  if (href.endsWith("/dashboard")) {
    if (href.startsWith("/agent/")) {
      if (!getCachedLeads("agent_dashboard")) {
        dedupedFetch("leads_agent_dashboard", async () => {
          try {
            const res = await fetch("/api/admin/leads?view=dashboard");
            if (res.ok) {
              const d = await res.json();
              setCachedLeads("agent_dashboard", d.leads || []);
            }
          } catch {}
        });
      }
      return;
    }

    const roleKey = href.startsWith("/admin/")
      ? "admin__All__All"
      : href.startsWith("/marketing/")
        ? "marketing__All__All"
        : href.startsWith("/mis/")
          ? "mis__All__All"
          : "team_leader__All__All";

    if (!getCachedDashboardStats(roleKey)) {
      dedupedFetch(`stats_${roleKey}`, async () => {
        try {
          const res = await fetch("/api/admin/dashboard-stats?month=All&location=All");
          if (res.ok) {
            const d = await res.json();
            setCachedDashboardStats(roleKey, d);
          }
        } catch {}
      });
    }

    if (href.startsWith("/team-leader/") && !getCachedMembers()) {
      dedupedFetch("members", async () => {
        try {
          const res = await fetch("/api/admin/members");
          if (res.ok) {
            const d = await res.json();
            setCachedMembers(d.members || []);
          }
        } catch {}
      });
    }
    return;
  }

  if (href.endsWith("/leads")) {
    const cacheRole = href.startsWith("/admin/")
      ? "admin"
      : href.startsWith("/agent/")
        ? "agent"
        : href.startsWith("/team-leader/")
          ? "team_leader"
          : href.startsWith("/marketing/")
            ? "marketing"
            : "mis";

    if (!getCachedLeads(cacheRole)) {
      dedupedFetch(`leads_${cacheRole}`, async () => {
        try {
          const res = await fetch("/api/admin/leads");
          if (res.ok) {
            const d = await res.json();
            setCachedLeads(cacheRole, d.leads || [], d.nextUniqueId);
          }
        } catch {}
      });
    }

    if (href.startsWith("/admin/") && !getCachedMembers()) {
      dedupedFetch("members", async () => {
        try {
          const res = await fetch("/api/admin/members");
          if (res.ok) {
            const d = await res.json();
            setCachedMembers(d.members || []);
          }
        } catch {}
      });
    }
    return;
  }

  if (href.endsWith("/members")) {
    if (!getCachedMembers()) {
      dedupedFetch("members", async () => {
        try {
          const res = await fetch("/api/admin/members");
          if (res.ok) {
            const d = await res.json();
            setCachedMembers(d.members || []);
          }
        } catch {}
      });
    }
    return;
  }

  if (href.endsWith("/form-builder")) {
    if (!getCachedFormConfig()) {
      dedupedFetch("form_config", async () => {
        try {
          const res = await fetch("/api/admin/form-config");
          if (res.ok) {
            const d = await res.json();
            if (d.config) setCachedFormConfig(d.config);
          }
        } catch {}
      });
    }
  }
}
