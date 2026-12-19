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

export function isFullProfileSelected(
  selectedNames: string[],
  activeProfileName?: string
): boolean {
  if (!activeProfileName) return false;
  const pkg = PROFILE_MAP[activeProfileName];
  if (!pkg || pkg.tests.length === 0) return false;
  const selectedSet = new Set(selectedNames);
  return pkg.tests.every((t) => selectedSet.has(t.name));
}

export function calculateSelectedTestsSummary(
  selectedNames: string[],
  activeProfileName?: string
): {
  totalCount: number;
  totalPrice: number;
  originalPrice: number;
  isFullProfile: boolean;
} {
  const pkg = activeProfileName ? PROFILE_MAP[activeProfileName] : undefined;
  const pkgTestsByName = new Map<string, TestItem>(
    (pkg?.tests || []).map((t) => [t.name, t])
  );
  const selectedSet = new Set(selectedNames);
  const isFullProfile = Boolean(
    pkg && pkg.tests.length > 0 && pkg.tests.every((t) => selectedSet.has(t.name))
  );

  let totalCount = 0;
  let originalPrice = 0;
  let extraTestsPrice = 0;

  for (const name of selectedNames) {
    const pkgItem = pkgTestsByName.get(name);
    const item = pkgItem || individualMap.get(name);
    if (item) {
      totalCount += Number(item.count) || 0;
      const itemPrice = Number(item.price) || 0;
      originalPrice += itemPrice;
      if (!pkgItem) {
        extraTestsPrice += itemPrice;
      }
    }
  }

  const totalPrice =
    isFullProfile && pkg ? pkg.discountPrice + extraTestsPrice : originalPrice;

  return { totalCount, totalPrice, originalPrice, isFullProfile };
}
