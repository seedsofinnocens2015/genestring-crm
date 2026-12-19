"use client";

import React, { useMemo, useState } from "react";
import { Search, CheckSquare, X } from "lucide-react";
import {
  INDIVIDUAL_PROFILE_OPTION,
  INDIVIDUAL_TESTS,
  PROFILE_MAP,
  PROFILE_TEST_NAMES,
  TestItem,
  calculateSelectedTestsSummary,
  formatSelectedTestNames,
  isFullProfileSelected,
  parseSelectedTestNames,
} from "@/lib/testCatalog";

export interface ClinicalTestValues {
  profileTestName: string;
  testName: string;
  testCount: string;
  testPrice: string;
  totalTestPrice: string;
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
  onUpdate,
  profileOptions,
  readOnly = false,
  labelWeight = "semibold",
}: ClinicalTestSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const labelClass =
    labelWeight === "bold"
      ? "block text-xs font-bold text-black mb-1.5"
      : "block text-xs font-semibold text-black mb-1.5";

  const selectedNames = useMemo(
    () => parseSelectedTestNames(testName),
    [testName]
  );

  const selectedSet = useMemo(() => new Set(selectedNames), [selectedNames]);

  const activeProfile = profileTestName ? PROFILE_MAP[profileTestName] : undefined;

  const selectionSummary = useMemo(
    () => calculateSelectedTestsSummary(selectedNames, profileTestName),
    [selectedNames, profileTestName]
  );

  const isFullProfile = useMemo(
    () => isFullProfileSelected(selectedNames, profileTestName),
    [selectedNames, profileTestName]
  );

  // Build dropdown options: Excel profiles + any custom FormBuilder options + legacy saved value
  const dropdownOptions = useMemo(() => {
    const merged = new Set<string>(PROFILE_TEST_NAMES);
    if (profileOptions && profileOptions.length > 0) {
      profileOptions.forEach((opt) => {
        if (opt && opt !== INDIVIDUAL_PROFILE_OPTION) merged.add(opt);
      });
    }
    if (
      profileTestName &&
      profileTestName !== INDIVIDUAL_PROFILE_OPTION &&
      !merged.has(profileTestName)
    ) {
      merged.add(profileTestName);
    }
    return Array.from(merged);
  }, [profileOptions, profileTestName]);

  // Build visible checkbox items
  const visibleTests = useMemo<TestItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const individualByName = new Map<string, TestItem>(
      INDIVIDUAL_TESTS.map((t) => [t.name, t])
    );

    if (activeProfile) {
      const pkgNames = new Set(activeProfile.tests.map((t) => t.name));
      const extraSelected: TestItem[] = selectedNames
        .filter((n) => !pkgNames.has(n))
        .map((n) => individualByName.get(n) || { name: n, count: 1, price: 0 });

      const baseList = [...activeProfile.tests, ...extraSelected];

      if (!q) return baseList;

      const matchingPkg = baseList.filter((t) =>
        t.name.toLowerCase().includes(q)
      );
      const baseNames = new Set(baseList.map((t) => t.name));
      const matchingOthers = INDIVIDUAL_TESTS.filter(
        (t) => !baseNames.has(t.name) && t.name.toLowerCase().includes(q)
      );

      return [...matchingPkg, ...matchingOthers];
    }

    // Individual / Custom mode (or no profile selected yet)
    const checkedItems: TestItem[] = selectedNames.map(
      (n) => individualByName.get(n) || { name: n, count: 1, price: 0 }
    );

    if (!q) {
      const remaining = INDIVIDUAL_TESTS.filter((t) => !selectedSet.has(t.name));
      return [...checkedItems, ...remaining];
    }

    const matchingChecked = checkedItems.filter((t) =>
      t.name.toLowerCase().includes(q)
    );
    const matchingUnchecked = INDIVIDUAL_TESTS.filter(
      (t) => !selectedSet.has(t.name) && t.name.toLowerCase().includes(q)
    );

    return [...matchingChecked, ...matchingUnchecked];
  }, [activeProfile, searchQuery, selectedNames, selectedSet]);

  const applySelectedTests = (
    nextNames: string[],
    nextProfileName: string = profileTestName
  ) => {
    if (nextNames.length === 0) {
      onUpdate({
        profileTestName: nextProfileName,
        testName: "",
        testCount: "",
        testPrice: "",
        totalTestPrice: "",
      });
      return;
    }

    const { totalCount, totalPrice } = calculateSelectedTestsSummary(
      nextNames,
      nextProfileName
    );
    onUpdate({
      profileTestName: nextProfileName,
      testName: formatSelectedTestNames(nextNames),
      testCount: String(totalCount),
      testPrice: String(totalPrice),
      totalTestPrice: String(totalPrice),
    });
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSearchQuery("");

    if (!val) {
      onUpdate({
        profileTestName: "",
        testName: "",
        testCount: "",
        testPrice: "",
        totalTestPrice: "",
      });
      return;
    }

    if (val === INDIVIDUAL_PROFILE_OPTION) {
      applySelectedTests(selectedNames, val);
      return;
    }

    const pkg = PROFILE_MAP[val];
    if (pkg) {
      const pkgTestNames = pkg.tests.map((t) => t.name);
      applySelectedTests(pkgTestNames, val);
    } else {
      onUpdate({ profileTestName: val });
    }
  };

  const handleToggleTest = (name: string) => {
    if (readOnly) return;
    const nextNames = selectedSet.has(name)
      ? selectedNames.filter((n) => n !== name)
      : [...selectedNames, name];
    applySelectedTests(nextNames);
  };

  const handleSelectAllProfileTests = () => {
    if (readOnly || !activeProfile) return;
    const pkgTestNames = activeProfile.tests.map((t) => t.name);
    const merged = Array.from(new Set([...pkgTestNames, ...selectedNames]));
    applySelectedTests(merged);
  };

  const handleClearTests = () => {
    if (readOnly) return;
    applySelectedTests([]);
  };

  return (
    <div className="space-y-4">
      {/* Row 1: Profile Test Name (Dropdown) + Test Name (Checkboxes) side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left: Profile Test Name Dropdown */}
        <div className="space-y-2">
          <label className={labelClass}>Profile Test Name</label>
          <select
            name="profileTestName"
            value={profileTestName}
            onChange={handleProfileChange}
            disabled={readOnly}
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-black text-xs focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146] font-medium"
          >
            <option value="">Select Profile Test Name</option>
            <option value={INDIVIDUAL_PROFILE_OPTION}>
              {INDIVIDUAL_PROFILE_OPTION}
            </option>
            {dropdownOptions.map((opt) => {
              const pkg = PROFILE_MAP[opt];
              return (
                <option key={opt} value={opt}>
                  {pkg ? `${opt} (₹${pkg.discountPrice})` : opt}
                </option>
              );
            })}
          </select>

          {activeProfile && (
            <div
              className={`flex flex-wrap items-center gap-2 text-[11px] rounded-lg px-3 py-2 border ${
                isFullProfile
                  ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
                  : "bg-amber-50/80 border-amber-200 text-amber-900"
              }`}
            >
              <span className="font-semibold">
                {activeProfile.tests.length} tests in profile
              </span>
              <span className="opacity-40">•</span>
              <span className="font-mono font-semibold">
                Full Profile: ₹{activeProfile.discountPrice}
              </span>
              {activeProfile.discountPrice < activeProfile.totalPrice && (
                <span className="font-mono text-[10px] line-through opacity-65">
                  ₹{activeProfile.totalPrice}
                </span>
              )}
              {!isFullProfile && selectedNames.length > 0 && (
                <>
                  <span className="opacity-40">•</span>
                  <span className="font-semibold">
                    Original Price Applied: ₹{selectionSummary.originalPrice}
                  </span>
                </>
              )}
            </div>
          )}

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
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {selectedNames.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-black font-medium"
                  >
                    <span className="truncate max-w-[220px]" title={name}>
                      {name}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => handleToggleTest(name)}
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

        {/* Right: Test Name Checkbox List */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-black flex items-center gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-[#2A7146]" />
              <span>Test Name</span>
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-[#2A7146] border border-emerald-200">
                {selectedNames.length} checked
              </span>
            </label>
            {!readOnly && activeProfile && (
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
            {/* Search input */}
            {!readOnly && (
              <div className="p-2 border-b border-slate-200 bg-slate-50/70 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeProfile
                      ? "Search in profile or add any test..."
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

            {/* Checkbox items list */}
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
              {visibleTests.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-400">
                  No matching tests found.
                </div>
              ) : (
                visibleTests.map((item) => {
                  const isChecked = selectedSet.has(item.name);
                  return (
                    <label
                      key={item.name}
                      className={`flex items-center justify-between gap-3 px-3 py-2 text-xs transition-colors ${
                        readOnly ? "cursor-default" : "cursor-pointer hover:bg-slate-50"
                      } ${isChecked ? "bg-emerald-50/60" : ""}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={readOnly}
                          onChange={() => handleToggleTest(item.name)}
                          className="w-4 h-4 rounded border-slate-300 text-[#2A7146] focus:ring-[#2A7146] shrink-0"
                        />
                        <span
                          className={`truncate ${
                            isChecked ? "font-semibold text-black" : "text-gray-800"
                          }`}
                          title={item.name}
                        >
                          {item.name}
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

            {!activeProfile && !readOnly && (
              <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-gray-500">
                Showing {visibleTests.length} of {INDIVIDUAL_TESTS.length} tests
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Test Count, Test Price, Total Test Price */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

        <div>
          <label className={labelClass}>Total Test Price (₹)</label>
          <input
            type="number"
            min="0"
            step="any"
            name="totalTestPrice"
            value={totalTestPrice}
            readOnly={readOnly}
            onChange={(e) => onUpdate({ totalTestPrice: e.target.value })}
            placeholder="Total test price"
            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-black text-xs font-mono font-semibold placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] focus:border-[#2A7146]"
          />
        </div>
      </div>
    </div>
  );
}
