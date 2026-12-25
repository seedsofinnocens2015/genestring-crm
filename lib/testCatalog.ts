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
  return calculateSelectedTestsSummary(selectedNames, activeProfileInput).isFullProfile;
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

export function normalizeDiscountPercentValue(
  discountRaw?: string | number | null
): string {
  const discStr = String(discountRaw ?? "").replace(/[^0-9.-]/g, "").trim();
  if (!discStr) return "";

  const pct = Number(discStr);
  if (!Number.isFinite(pct)) return "";

  const clamped = Math.max(0, Math.min(100, pct));
  return `${Number(clamped.toFixed(2))}%`;
}

export function calculateOfferedPriceFromDiscount(
  totalPriceRaw?: string | number | null,
  discountRaw?: string | number | null
): string {
  const totalStr = String(totalPriceRaw ?? "").replace(/[^0-9.-]/g, "").trim();
  const discStr = String(discountRaw ?? "").replace(/[^0-9.-]/g, "").trim();
  if (!totalStr || !discStr) return "";

  const total = Number(totalStr);
  const pct = Number(discStr);
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(pct)) {
    return "";
  }

  const clampedPct = Math.max(0, Math.min(100, pct));
  const offered = total * (1 - clampedPct / 100);
  return String(Number(offered.toFixed(2)));
}

function getTestItemInfo(
  name: string,
  activeProfileTestsByName: Map<string, TestItem>
): TestItem | undefined {
  return activeProfileTestsByName.get(name) || individualMap.get(name);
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

  const realProfileNames = profileNames.filter(
    (p) => p && p !== INDIVIDUAL_PROFILE_OPTION && Boolean(PROFILE_MAP[p])
  );

  // Build multiset counts of selected tests so duplicate tests across multiple profiles count individually
  const remainingCounts = new Map<string, number>();
  for (const rawName of selectedNames) {
    const name = rawName.trim();
    if (!name) continue;
    remainingCounts.set(name, (remainingCounts.get(name) || 0) + 1);
  }

  const fullPackages: ProfilePackage[] = [];
  const activeProfileTestsByName = new Map<string, TestItem>();

  for (const pName of realProfileNames) {
    const pkg = PROFILE_MAP[pName];
    if (!pkg || pkg.tests.length === 0) continue;

    const pkgNeeded = new Map<string, number>();
    for (const t of pkg.tests) {
      if (!activeProfileTestsByName.has(t.name)) {
        activeProfileTestsByName.set(t.name, t);
      }
      pkgNeeded.set(t.name, (pkgNeeded.get(t.name) || 0) + 1);
    }

    let canSatisfyFull = true;
    for (const [tName, reqQty] of pkgNeeded.entries()) {
      if ((remainingCounts.get(tName) || 0) < reqQty) {
        canSatisfyFull = false;
        break;
      }
    }

    if (canSatisfyFull) {
      fullPackages.push(pkg);
      for (const [tName, reqQty] of pkgNeeded.entries()) {
        remainingCounts.set(tName, (remainingCounts.get(tName) || 0) - reqQty);
      }
    }
  }

  const isFullProfile =
    realProfileNames.length > 0 && fullPackages.length === realProfileNames.length;

  let totalCount = 0;
  let originalPrice = 0;

  for (const rawName of selectedNames) {
    const item = getTestItemInfo(rawName.trim(), activeProfileTestsByName);
    if (item) {
      totalCount += Number(item.count) || 0;
      originalPrice += Number(item.price) || 0;
    }
  }

  let extraTestsPrice = 0;
  for (const [tName, remQty] of remainingCounts.entries()) {
    if (remQty <= 0) continue;
    const item = getTestItemInfo(tName, activeProfileTestsByName);
    if (item) {
      extraTestsPrice += (Number(item.price) || 0) * remQty;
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
