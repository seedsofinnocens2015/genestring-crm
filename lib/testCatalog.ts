import {
  PROFILE_DISCOUNT_PRICES,
  RAW_PROFILES,
  RAW_STANDALONE_TESTS,
} from "./testCatalogData";

export interface TestItem {
  name: string;
  count: number;
  price: number;
}

export interface ProfilePackage {
  name: string;
  totalPrice: number;
  discountPrice: number;
  tests: TestItem[];
}

export const TEST_SEPARATOR = " | ";
export const INDIVIDUAL_PROFILE_OPTION = "Individual / Custom Tests";

export const PROFILE_PACKAGES: ProfilePackage[] = RAW_PROFILES.map(
  ([name, totalPrice, tests]) => ({
    name,
    totalPrice,
    discountPrice: PROFILE_DISCOUNT_PRICES[name] ?? totalPrice,
    tests: tests.map(([tName, count, price]) => ({
      name: tName,
      count,
      price,
    })),
  })
);

export const PROFILE_TEST_NAMES: string[] = PROFILE_PACKAGES.map((p) => p.name);

export const PROFILE_MAP: Record<string, ProfilePackage> = Object.fromEntries(
  PROFILE_PACKAGES.map((p) => [p.name, p])
);

// Deduplicate standalone tests while preserving valid prices and appending any
// tests that only appear inside profiles.
const individualMap = new Map<string, TestItem>();

for (const [rawName, count, price] of RAW_STANDALONE_TESTS) {
  const name = rawName.trim();
  if (!name) continue;
  const existing = individualMap.get(name);
  if (!existing || (existing.price === 0 && price > 0)) {
    individualMap.set(name, { name, count: count || 1, price: price || 0 });
  }
}

for (const pkg of PROFILE_PACKAGES) {
  for (const t of pkg.tests) {
    const existing = individualMap.get(t.name);
    if (!existing) {
      individualMap.set(t.name, { ...t });
    } else if (existing.price === 0 && t.price > 0) {
      individualMap.set(t.name, { ...existing, price: t.price });
    }
  }
}

export const INDIVIDUAL_TESTS: TestItem[] = Array.from(individualMap.values());

export function parseSelectedTestNames(raw?: string | null): string[] {
  if (!raw || typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.includes(TEST_SEPARATOR)) {
    return trimmed
      .split(TEST_SEPARATOR)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [trimmed];
}

export function formatSelectedTestNames(names: string[]): string {
  return names
    .map((n) => n.trim())
    .filter(Boolean)
    .join(TEST_SEPARATOR);
}

export function parseSelectedProfileNames(raw?: string | null): string[] {
  return parseSelectedTestNames(raw);
}

export function formatSelectedProfileNames(names: string[]): string {
  return formatSelectedTestNames(names);
}

export function isFullProfileSelected(
  selectedNames: string[],
  activeProfileInput?: string | string[]
): boolean {
  const profileNames = Array.isArray(activeProfileInput)
    ? activeProfileInput
    : parseSelectedProfileNames(activeProfileInput);
  const realProfiles = profileNames.filter(
    (n) => n && n !== INDIVIDUAL_PROFILE_OPTION && Boolean(PROFILE_MAP[n])
  );
  if (realProfiles.length === 0) return false;
  const selectedSet = new Set(selectedNames);
  return realProfiles.every((name) => {
    const pkg = PROFILE_MAP[name];
    return pkg && pkg.tests.length > 0 && pkg.tests.every((t) => selectedSet.has(t.name));
  });
}

export function calculateDiscountPercent(
  totalPriceRaw?: string | number | null,
  offeredPriceRaw?: string | number | null
): string {
  const totalStr = String(totalPriceRaw ?? "").replace(/[^0-9.-]/g, "").trim();
  const offeredStr = String(offeredPriceRaw ?? "").replace(/[^0-9.-]/g, "").trim();
  if (!totalStr || !offeredStr) return "";

  const total = Number(totalStr);
  const offered = Number(offeredStr);
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(offered)) {
    return "";
  }

  const rawPct = ((total - offered) / total) * 100;
  const clamped = Math.max(0, Math.min(100, rawPct));
  return `${Number(clamped.toFixed(2))}%`;
}

export function calculateSelectedTestsSummary(
  selectedNames: string[],
  activeProfileInput?: string | string[]
): {
  totalCount: number;
  totalPrice: number;
  originalPrice: number;
  isFullProfile: boolean;
  fullProfileNames: string[];
} {
  const profileNames = Array.isArray(activeProfileInput)
    ? activeProfileInput
    : parseSelectedProfileNames(activeProfileInput);

  const selectedSet = new Set(selectedNames);
  const fullPackages: ProfilePackage[] = [];
  const coveredByFullProfile = new Set<string>();
  const activeProfileTestsByName = new Map<string, TestItem>();

  for (const pName of profileNames) {
    if (!pName || pName === INDIVIDUAL_PROFILE_OPTION) continue;
    const pkg = PROFILE_MAP[pName];
    if (!pkg || pkg.tests.length === 0) continue;

    for (const t of pkg.tests) {
      if (!activeProfileTestsByName.has(t.name)) {
        activeProfileTestsByName.set(t.name, t);
      }
    }

    if (pkg.tests.every((t) => selectedSet.has(t.name))) {
      fullPackages.push(pkg);
      for (const t of pkg.tests) {
        coveredByFullProfile.add(t.name);
      }
    }
  }

  const isFullProfile =
    profileNames.some((p) => p && p !== INDIVIDUAL_PROFILE_OPTION && Boolean(PROFILE_MAP[p])) &&
    fullPackages.length ===
      profileNames.filter((p) => p && p !== INDIVIDUAL_PROFILE_OPTION && Boolean(PROFILE_MAP[p])).length;

  let totalCount = 0;
  let originalPrice = 0;
  let extraTestsPrice = 0;

  for (const name of selectedNames) {
    const pkgItem = activeProfileTestsByName.get(name);
    const item = pkgItem || individualMap.get(name);
    if (item) {
      totalCount += Number(item.count) || 0;
      const itemPrice = Number(item.price) || 0;
      originalPrice += itemPrice;
      if (!coveredByFullProfile.has(name)) {
        extraTestsPrice += itemPrice;
      }
    }
  }

  const discountPackageSum = fullPackages.reduce((sum, pkg) => sum + pkg.discountPrice, 0);
  const totalPrice =
    fullPackages.length > 0 ? discountPackageSum + extraTestsPrice : originalPrice;

  return {
    totalCount,
    totalPrice,
    originalPrice,
    isFullProfile,
    fullProfileNames: fullPackages.map((p) => p.name),
  };
}
