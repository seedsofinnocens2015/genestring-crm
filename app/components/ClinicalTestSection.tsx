"use client";

import React, { useMemo, useState } from "react";
import { Search, CheckSquare, X, Layers } from "lucide-react";
import {
  INDIVIDUAL_PROFILE_OPTION,
  INDIVIDUAL_TESTS,
  PROFILE_MAP,
  PROFILE_TEST_NAMES,
  TestItem,
  calculateDiscountPercent,
  calculateOfferedPriceFromDiscount,
  calculateSelectedTestsSummary,
  formatSelectedProfileNames,
  formatSelectedTestNames,
  normalizeDiscountPercentValue,
  parseSelectedProfileNames,
  parseSelectedTestNames,
} from "@/lib/testCatalog";

export interface ClinicalTestValues {
  profileTestName: string;
  testName: string;
  testCount: string;
  testPrice: string;
  totalTestPrice: string;
  offeredPrice: string;
  discountPercent: string;
}

interface ClinicalTestSectionProps extends ClinicalTestValues {
  onUpdate: (updates: Partial<ClinicalTestValues>) => void;
  profileOptions?: string[];
  readOnly?: boolean;
  labelWeight?: "bold" | "semibold";
}

export default function ClinicalTestSection({
  profileTestName,
  testName,
  testCount,
  testPrice,
  totalTestPrice,
  offeredPrice,
  discountPercent,
  onUpdate,
  profileOptions,
  readOnly = false,
  labelWeight = "semibold",
}: ClinicalTestSectionProps) {
  const [profileSearchQuery, setProfileSearchQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [lastEditedPricingField, setLastEditedPricingField] = useState<
    "offered" | "discount"
  >("offered");

  const labelClass =
    labelWeight === "bold"
      ? "block text-xs font-bold text-black mb-1.5"
      : "block text-xs font-semibold text-black mb-1.5";

  const selectedProfiles = useMemo(
    () => parseSelectedProfileNames(profileTestName),
    [profileTestName]
  );

  const selectedProfileSet = useMemo(
    () => new Set(selectedProfiles),
    [selectedProfiles]
  );

  const selectedNames = useMemo(
    () => parseSelectedTestNames(testName),
    [testName]
  );

  const selectedCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of selectedNames) {
      map.set(n, (map.get(n) || 0) + 1);
    }
    return map;
  }, [selectedNames]);

  const selectedSet = useMemo(() => new Set(selectedNames), [selectedNames]);

  interface VisibleTestRow extends TestItem {
    profileName?: string;
    occurrenceIndex: number;
  }

  const activeRealProfiles = useMemo(
    () =>
      selectedProfiles
        .map((n) => PROFILE_MAP[n])
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [selectedProfiles]
  );

  const selectionSummary = useMemo(
    () => calculateSelectedTestsSummary(selectedNames, selectedProfiles),
    [selectedNames, selectedProfiles]
  );

  const isCustomMode =
    selectedProfileSet.has(INDIVIDUAL_PROFILE_OPTION) ||
    activeRealProfiles.length === 0;

  // Build profile checkbox options: Excel profiles + custom FormBuilder options + saved values
  const allProfileOptions = useMemo(() => {
    const merged = new Set<string>(PROFILE_TEST_NAMES);
    if (profileOptions && profileOptions.length > 0) {
      profileOptions.forEach((opt) => {
        if (opt && opt !== INDIVIDUAL_PROFILE_OPTION) merged.add(opt);
      });
    }
    selectedProfiles.forEach((opt) => {
      if (opt && opt !== INDIVIDUAL_PROFILE_OPTION && !merged.has(opt)) {
        merged.add(opt);
      }
    });
    return Array.from(merged);
  }, [profileOptions, selectedProfiles]);

  const visibleProfileOptions = useMemo(() => {
    const q = profileSearchQuery.trim().toLowerCase();
    const list = [INDIVIDUAL_PROFILE_OPTION, ...allProfileOptions];
    const checked = list.filter((p) => selectedProfileSet.has(p));
    const unchecked = list.filter((p) => !selectedProfileSet.has(p));
    const ordered = [...checked, ...unchecked];
    if (!q) return ordered;
    return ordered.filter((opt) => opt.toLowerCase().includes(q));
  }, [allProfileOptions, profileSearchQuery, selectedProfileSet]);

  // Build visible test checkbox items (preserving duplicate tests across multiple selected profiles)
  const visibleTests = useMemo<VisibleTestRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const individualByName = new Map<string, TestItem>(
      INDIVIDUAL_TESTS.map((t) => [t.name, t])
    );

    if (activeRealProfiles.length > 0) {
      const seenPerTest = new Map<string, number>();
      const profileRows: VisibleTestRow[] = [];

      for (const pkg of activeRealProfiles) {
        for (const t of pkg.tests) {
          const occ = seenPerTest.get(t.name) || 0;
          seenPerTest.set(t.name, occ + 1);
          profileRows.push({
            ...t,
            profileName: pkg.name,
            occurrenceIndex: occ,
          });
        }
      }

      // Any extra selected occurrences beyond what the active profiles contain
      const extraRows: VisibleTestRow[] = [];
      for (const [name, totalSelected] of selectedCounts.entries()) {
        const inProfilesCount = seenPerTest.get(name) || 0;
        if (totalSelected > inProfilesCount) {
          const base = individualByName.get(name) || { name, count: 1, price: 0 };
          for (let occ = inProfilesCount; occ < totalSelected; occ++) {
            extraRows.push({
              ...base,
              occurrenceIndex: occ,
            });
          }
        }
      }

      const baseList = [...profileRows, ...extraRows];

      if (!q) return baseList;

      const matchingPkg = baseList.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          (t.profileName && t.profileName.toLowerCase().includes(q))
      );
      const baseNames = new Set(baseList.map((t) => t.name));
      const matchingOthers: VisibleTestRow[] = INDIVIDUAL_TESTS.filter(
        (t) => !baseNames.has(t.name) && t.name.toLowerCase().includes(q)
      ).map((t) => ({ ...t, occurrenceIndex: 0 }));

      return [...matchingPkg, ...matchingOthers];
    }

    // Individual / Custom mode (or no profile selected yet)
    const seenCustom = new Map<string, number>();
    const checkedItems: VisibleTestRow[] = selectedNames.map((n) => {
      const occ = seenCustom.get(n) || 0;
      seenCustom.set(n, occ + 1);
      return {
        ...(individualByName.get(n) || { name: n, count: 1, price: 0 }),
        occurrenceIndex: occ,
      };
    });

    if (!q) {
      const remaining: VisibleTestRow[] = INDIVIDUAL_TESTS.filter(
        (t) => !selectedSet.has(t.name)
      ).map((t) => ({ ...t, occurrenceIndex: 0 }));
      return [...checkedItems, ...remaining];
    }

    const matchingChecked = checkedItems.filter((t) =>
      t.name.toLowerCase().includes(q)
    );
    const matchingUnchecked: VisibleTestRow[] = INDIVIDUAL_TESTS.filter(
      (t) => !selectedSet.has(t.name) && t.name.toLowerCase().includes(q)
    ).map((t) => ({ ...t, occurrenceIndex: 0 }));

    return [...matchingChecked, ...matchingUnchecked];
  }, [activeRealProfiles, searchQuery, selectedCounts, selectedNames, selectedSet]);

  const applySelectedTests = (
    nextNames: string[],
    nextProfiles: string[] = selectedProfiles
  ) => {
    const formattedProfiles = formatSelectedProfileNames(nextProfiles);

    if (nextNames.length === 0) {
      onUpdate({
        profileTestName: formattedProfiles,
        testName: "",
        testCount: "",
        testPrice: "",
        totalTestPrice: "",
        ...(lastEditedPricingField === "discount"
          ? { offeredPrice: "" }
          : { discountPercent: "" }),
      });
      return;
    }

    const { totalCount, totalPrice } = calculateSelectedTestsSummary(
      nextNames,
      nextProfiles
    );
    const nextTotalStr = String(totalPrice);
    const pricingUpdates =
      lastEditedPricingField === "discount" && discountPercent.trim()
        ? {
            discountPercent,
            offeredPrice: calculateOfferedPriceFromDiscount(
              nextTotalStr,
              discountPercent
            ),
          }
        : {
            discountPercent: calculateDiscountPercent(nextTotalStr, offeredPrice),
          };
    onUpdate({
      profileTestName: formattedProfiles,
      testName: formatSelectedTestNames(nextNames),
      testCount: String(totalCount),
      testPrice: nextTotalStr,
      totalTestPrice: nextTotalStr,
      ...pricingUpdates,
    });
  };

  const handleToggleProfile = (profileName: string) => {
    if (readOnly) return;

    if (profileName === INDIVIDUAL_PROFILE_OPTION) {
      if (selectedProfileSet.has(INDIVIDUAL_PROFILE_OPTION)) {
        const nextProfiles = selectedProfiles.filter(
          (p) => p !== INDIVIDUAL_PROFILE_OPTION
        );
        applySelectedTests(selectedNames, nextProfiles);
      } else {
        applySelectedTests(selectedNames, [INDIVIDUAL_PROFILE_OPTION]);
      }
      return;
    }

    const withoutIndividual = selectedProfiles.filter(
      (p) => p !== INDIVIDUAL_PROFILE_OPTION
    );

    if (selectedProfileSet.has(profileName)) {
      const nextProfiles = withoutIndividual.filter((p) => p !== profileName);
      const removedPkg = PROFILE_MAP[profileName];

      // Remove one occurrence per test in the unchecked profile while preserving
      // common tests belonging to other checked profiles or extra custom tests.
      const toRemoveCounts = new Map<string, number>();
      for (const t of removedPkg?.tests || []) {
        toRemoveCounts.set(t.name, (toRemoveCounts.get(t.name) || 0) + 1);
      }

      const nextNames: string[] = [];
      for (const n of selectedNames) {
        const rem = toRemoveCounts.get(n) || 0;
        if (rem > 0) {
          toRemoveCounts.set(n, rem - 1);
        } else {
          nextNames.push(n);
        }
      }
      applySelectedTests(nextNames, nextProfiles);
    } else {
      const nextProfiles = [...withoutIndividual, profileName];
      const pkg = PROFILE_MAP[profileName];
      const pkgTestNames = pkg ? pkg.tests.map((t) => t.name) : [];
      const mergedNames = [...selectedNames, ...pkgTestNames];
      applySelectedTests(mergedNames, nextProfiles);
    }
  };

  const handleClearProfiles = () => {
    if (readOnly) return;
    onUpdate({
      profileTestName: "",
      testName: "",
      testCount: "",
      testPrice: "",
      totalTestPrice: "",
      ...(lastEditedPricingField === "discount"
        ? { offeredPrice: "" }
        : { discountPercent: "" }),
    });
  };

  const handleToggleTestOccurrence = (name: string, shouldCheck: boolean) => {
    if (readOnly) return;
    if (shouldCheck) {
      applySelectedTests([...selectedNames, name]);
    } else {
      const lastIdx = selectedNames.lastIndexOf(name);
      if (lastIdx === -1) return;
      const nextNames = selectedNames.filter((_, i) => i !== lastIdx);
      applySelectedTests(nextNames);
    }
  };

  const handleRemoveChipAtIndex = (indexToRemove: number) => {
    if (readOnly) return;
    const nextNames = selectedNames.filter((_, i) => i !== indexToRemove);
    applySelectedTests(nextNames);
  };

  const handleSelectAllProfileTests = () => {
    if (readOnly || activeRealProfiles.length === 0) return;
    const requiredPerTest = new Map<string, number>();
    const orderedProfileTests: string[] = [];
    for (const p of activeRealProfiles) {
      for (const t of p.tests) {
        requiredPerTest.set(t.name, (requiredPerTest.get(t.name) || 0) + 1);
        orderedProfileTests.push(t.name);
      }
    }

    // Preserve extra occurrences beyond required profile tests, while filling any missing ones
    const currentCounts = new Map<string, number>();
    for (const n of selectedNames) {
      currentCounts.set(n, (currentCounts.get(n) || 0) + 1);
    }

    const extraCustom: string[] = [];
    for (const [n, qty] of currentCounts.entries()) {
      const req = requiredPerTest.get(n) || 0;
      for (let k = req; k < qty; k++) {
        extraCustom.push(n);
      }
    }

    applySelectedTests([...orderedProfileTests, ...extraCustom]);
  };

  const handleClearTests = () => {
    if (readOnly) return;
    applySelectedTests([]);
  };

  const handleTotalPriceChange = (val: string) => {
    if (readOnly) return;
    if (lastEditedPricingField === "discount" && discountPercent.trim()) {
      onUpdate({
        totalTestPrice: val,
        offeredPrice: calculateOfferedPriceFromDiscount(val, discountPercent),
      });
      return;
    }
    onUpdate({
      totalTestPrice: val,
      discountPercent: calculateDiscountPercent(val, offeredPrice),
    });
  };

  const handleOfferedPriceChange = (val: string) => {
    if (readOnly) return;
    setLastEditedPricingField("offered");
    onUpdate({
      offeredPrice: val,
      discountPercent: calculateDiscountPercent(totalTestPrice, val),
    });
  };

  const handleDiscountPercentChange = (val: string) => {
    if (readOnly) return;
    setLastEditedPricingField("discount");
    const cleaned = val.replace(/[^0-9.%]/g, "");
    onUpdate({
      discountPercent: cleaned,
      offeredPrice: calculateOfferedPriceFromDiscount(totalTestPrice, cleaned),
    });
  };

  const handleDiscountPercentBlur = () => {
    if (readOnly) return;
    const normalized = normalizeDiscountPercentValue(discountPercent);
    if (normalized) {
      onUpdate({
        discountPercent: normalized,
        offeredPrice: calculateOfferedPriceFromDiscount(
          totalTestPrice,
          normalized
        ),
      });
    } else if (discountPercent.trim()) {
      onUpdate({ discountPercent: "", offeredPrice: "" });
    }
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Profile Test Name (Multi-Select Checkboxes) + Test Name (Checkboxes) side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left: Profile Test Name Multi-Select Checkboxes */}
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-black flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#2A7146]" />
              <span>Profile Test Name</span>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-[#2A7146] border border-emerald-200">
                {selectedProfiles.length} selected
              </span>
            </label>
            {!readOnly && selectedProfiles.length > 0 && (
              <button
                type="button"
                onClick={handleClearProfiles}
                className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Clear Profiles
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-300 rounded-xl overflow-hidden">
            {!readOnly && (
              <div className="p-2 border-b border-slate-200 bg-slate-50/70 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={profileSearchQuery}
                  onChange={(e) => setProfileSearchQuery(e.target.value)}
                  placeholder={`Search from ${allProfileOptions.length} profiles...`}
                  className="w-full bg-transparent text-xs text-black placeholder-slate-400 focus:outline-none"
                />
                {profileSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setProfileSearchQuery("")}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear profile search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
              {visibleProfileOptions.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-400">
                  No matching profiles found.
                </div>
              ) : (
                visibleProfileOptions.map((opt) => {
                  const isChecked = selectedProfileSet.has(opt);
                  const pkg = PROFILE_MAP[opt];
                  return (
                    <label
                      key={opt}
                      className={`flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                        readOnly
                          ? "cursor-default"
                          : "cursor-pointer hover:bg-slate-50"
                      } ${isChecked ? "bg-emerald-50/70" : ""}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={readOnly}
                          onChange={() => handleToggleProfile(opt)}
                          className="w-4 h-4 rounded border-slate-300 text-[#2A7146] focus:ring-[#2A7146] shrink-0"
                        />
                        <span
                          className={`truncate ${
                            isChecked
                              ? "font-semibold text-black"
                              : "text-gray-800"
                          }`}
                          title={opt}
                        >
                          {opt}
                        </span>
                      </span>
                      {pkg && (
                        <span className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-gray-600">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                            {pkg.tests.length} tests
                          </span>
                          {pkg.discountPrice < pkg.totalPrice && (
                            <span
                              className="text-gray-400 line-through"
                              title="Original Price"
                            >
                              ₹{pkg.totalPrice}
                            </span>
                          )}
                          <span
                            className="font-semibold text-[#2A7146] min-w-[48px] text-right"
                            title={
                              pkg.discountPrice < pkg.totalPrice
                                ? "Full Profile Discount Price"
                                : "Original Price"
                            }
                          >
                            ₹{pkg.discountPrice}
                          </span>
                        </span>
                      )}
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Profile pricing status banner */}
          {activeRealProfiles.length > 0 && (
            <div
              className={`flex flex-wrap items-center gap-2 text-[11px] rounded-lg px-3 py-2 border ${
                selectionSummary.isFullProfile
                  ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
                  : "bg-amber-50/80 border-amber-200 text-amber-900"
              }`}
            >
              <span className="font-semibold">
                {activeRealProfiles.length} profile
                {activeRealProfiles.length > 1 ? "s" : ""} selected
              </span>
              <span className="opacity-40">•</span>
              <span className="font-mono font-semibold">
                Full Profile{activeRealProfiles.length > 1 ? "s" : ""}:{" "}
                {selectionSummary.fullProfileNames.length}/
                {activeRealProfiles.length}
              </span>
              {selectionSummary.originalPrice > 0 && (
                <>
                  <span className="opacity-40">•</span>
                  <span className="font-semibold">
                    Original Price: ₹{selectionSummary.originalPrice}
                  </span>
                </>
              )}
              <span className="opacity-40">•</span>
              <span className="font-semibold">
                {selectionSummary.isFullProfile
                  ? "Full Profile Total"
                  : "Calculated Total"}
                : ₹{selectionSummary.totalPrice}
              </span>
              {!selectionSummary.isFullProfile && selectedNames.length > 0 && (
                <>
                  <span className="opacity-40">•</span>
                  <span className="font-semibold">
                    Partial selection uses original test price
                  </span>
                </>
              )}
            </div>
          )}

          {/* Selected Profiles Chips Preview */}
          {selectedProfiles.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600">
                <span>Selected Profiles ({selectedProfiles.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {selectedProfiles.map((name) => {
                  const pkg = PROFILE_MAP[name];
                  return (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] text-[#2A7146] font-semibold"
                    >
                      <span className="truncate max-w-[200px]" title={name}>
                        {name}
                      </span>
                      {pkg && pkg.discountPrice < pkg.totalPrice && (
                        <span className="font-mono text-[10px] text-gray-400 line-through">
                          ₹{pkg.totalPrice}
                        </span>
                      )}
                      {pkg && (
                        <span className="font-mono text-[10px] font-bold text-[#2A7146]">
                          ₹{pkg.discountPrice}
                        </span>
                      )}
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => handleToggleProfile(name)}
                          className="text-[#2A7146]/70 hover:text-rose-600 cursor-pointer"
                          aria-label={`Remove profile ${name}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Test Name Checkbox List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-black flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-[#2A7146]" />
              <span>Test Name</span>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-[#2A7146] border border-emerald-200">
                {selectedNames.length} checked
              </span>
            </label>
            {!readOnly && activeRealProfiles.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAllProfileTests}
                className="text-[11px] font-semibold text-[#2A7146] hover:underline cursor-pointer"
              >
                Select All Profile Tests
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-300 rounded-xl overflow-hidden">
            {!readOnly && (
              <div className="p-2 border-b border-slate-200 bg-slate-50/70 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeRealProfiles.length > 0
                      ? "Search in selected profiles or add any test..."
                      : `Search from ${INDIVIDUAL_TESTS.length} tests...`
                  }
                  className="w-full bg-transparent text-xs text-black placeholder-slate-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer"
                    aria-label="Clear test search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
              {visibleTests.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-400">
                  No matching tests found.
                </div>
              ) : (
                visibleTests.map((item, idx) => {
                  const currentQty = selectedCounts.get(item.name) || 0;
                  const isChecked = item.occurrenceIndex < currentQty;
                  return (
                    <label
                      key={`${item.profileName || "custom"}__${item.name}__${item.occurrenceIndex}__${idx}`}
                      className={`flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                        readOnly
                          ? "cursor-default"
                          : "cursor-pointer hover:bg-slate-50"
                      } ${isChecked ? "bg-emerald-50/60" : ""}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={readOnly}
                          onChange={() => handleToggleTestOccurrence(item.name, !isChecked)}
                          className="w-4 h-4 rounded border-slate-300 text-[#2A7146] focus:ring-[#2A7146] shrink-0"
                        />
                        <span className="min-w-0 flex items-center gap-1.5">
                          <span
                            className={`truncate ${
                              isChecked
                                ? "font-semibold text-black"
                                : "text-gray-800"
                            }`}
                            title={item.name}
                          >
                            {item.name}
                          </span>
                          {item.profileName && activeRealProfiles.length > 1 && (
                            <span
                              className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 truncate max-w-[130px] shrink-0"
                              title={item.profileName}
                            >
                              {item.profileName}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-gray-600">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200">
                          {item.count}
                        </span>
                        <span className="font-semibold text-[#2A7146] min-w-[48px] text-right">
                          ₹{item.price}
                        </span>
                      </span>
                    </label>
                  );
                })
              )}
            </div>

            {isCustomMode && !readOnly && (
              <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-gray-500">
                Showing {visibleTests.length} of {INDIVIDUAL_TESTS.length} tests
              </div>
            )}
          </div>

          {/* Selected Tests Chips Preview */}
          {selectedNames.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600">
                <span>Selected Tests ({selectedNames.length})</span>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleClearTests}
                    className="text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {selectedNames.map((name, idx) => (
                  <span
                    key={`${name}__${idx}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-black font-medium"
                  >
                    <span className="truncate max-w-[220px]" title={name}>
                      {name}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => handleRemoveChipAtIndex(idx)}
                        className="text-gray-400 hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove ${name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Test Count, Test Price, Total Test Price */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
        <div>
          <label className={labelClass}>Test Count</label>
          <input
            type="number"
            min="0"
            name="testCount"
            value={testCount}
            readOnly={readOnly}
            onChange={(e) => onUpdate({ testCount: e.target.value })}
            placeholder="Auto-calculated from checked tests"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-black text-xs font-mono font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146]"
          />
        </div>

        <div>
          <label className={labelClass}>Test Price (₹)</label>
          <input
            type="number"
            min="0"
            step="any"
            name="testPrice"
            value={testPrice}
            readOnly={readOnly}
            onChange={(e) => onUpdate({ testPrice: e.target.value })}
            placeholder="Auto-summed from checked tests"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-black text-xs font-mono font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146]"
          />
        </div>

        {/* Column 3: Total Test Price + Offered Price directly under Total + Discount % */}
        <div className="space-y-3">
          <div>
            <label className={labelClass}>Total Test Price (₹)</label>
            <input
              type="number"
              min="0"
              step="any"
              name="totalTestPrice"
              value={totalTestPrice}
              readOnly={readOnly}
              onChange={(e) => handleTotalPriceChange(e.target.value)}
              placeholder="Total test price"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-black text-xs font-mono font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146]"
            />
          </div>

          <div>
            <label className={labelClass}>Offered Price (₹)</label>
            <input
              type="number"
              min="0"
              step="any"
              name="offeredPrice"
              value={offeredPrice}
              readOnly={readOnly}
              onChange={(e) => handleOfferedPriceChange(e.target.value)}
              placeholder="Enter offered price"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-black text-xs font-mono font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146]"
            />
          </div>

          <div>
            <label className={labelClass}>Discount %</label>
            <input
              type="text"
              name="discountPercent"
              value={discountPercent}
              readOnly={readOnly}
              onChange={(e) => handleDiscountPercentChange(e.target.value)}
              onBlur={handleDiscountPercentBlur}
              placeholder="Enter discount % or auto"
              className={`w-full px-3.5 py-2.5 border rounded-xl text-[#2A7146] text-xs font-mono font-bold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146] ${
                readOnly
                  ? "bg-slate-50 border-slate-200 cursor-default"
                  : "bg-white border-slate-300"
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
