"use client";

import React, { useState } from "react";
import { fetchPincodeDetails } from "@/lib/pincodeClient";

interface PincodeAddressFieldsProps {
  patientAddress: string;
  pincode: string;
  city: string;
  district?: string;
  state: string;
  country: string;
  onUpdate: (updates: {
    patientAddress?: string;
    pincode?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
  }) => void;
  readOnly?: boolean;
  labelWeight?: "bold" | "semibold";
}

export default function PincodeAddressFields({
  patientAddress,
  pincode,
  city,
  district = "",
  state,
  country,
  onUpdate,
  readOnly = false,
  labelWeight = "semibold",
}: PincodeAddressFieldsProps) {
  const [pincodeStatus, setPincodeStatus] = useState<
    "idle" | "loading" | "matched" | "not_found"
  >("idle");

  const labelClass =
    labelWeight === "bold"
      ? "block text-xs font-bold text-black mb-1.5"
      : "block text-xs font-semibold text-black mb-1.5";

  const handlePincodeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
    onUpdate({ pincode: digits });
    if (digits.length < 6) {
      setPincodeStatus("idle");
      return;
    }

    setPincodeStatus("loading");
    try {
      const info = await fetchPincodeDetails(digits);
      if (info) {
        onUpdate({
          pincode: digits,
          city: info.city || city,
          district: info.district || district,
          state: info.state || state,
          country: info.country || "India",
        });
        setPincodeStatus("matched");
      } else {
        setPincodeStatus("not_found");
      }
    } catch {
      setPincodeStatus("idle");
    }
  };

  return (
    <>
      {/* Patient Address */}
      <div className="sm:col-span-2 lg:col-span-4">
        <label className={labelClass}>Patient Address</label>
        <textarea
          name="patientAddress"
          rows={2}
          value={patientAddress}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={(e) => onUpdate({ patientAddress: e.target.value })}
          placeholder="House / Flat No., Street, Area, Landmark..."
          className={`w-full px-3.5 py-2.5 border rounded-xl text-black text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] resize-none ${
            readOnly
              ? "bg-slate-50 border-slate-200 cursor-default"
              : "bg-white border-slate-300"
          }`}
        />
      </div>

      {/* Pincode (6 Digits) */}
      <div>
        <label className={`${labelClass} flex items-center justify-between gap-2`}>
          <span>Pincode</span>
          {!readOnly && pincodeStatus === "loading" && (
            <span className="text-[10px] font-semibold text-gray-500">Checking...</span>
          )}
          {!readOnly && pincodeStatus === "matched" && (
            <span className="text-[10px] font-semibold text-[#2A7146]">✓ Auto-filled</span>
          )}
          {!readOnly && pincodeStatus === "not_found" && (
            <span className="text-[10px] font-semibold text-amber-600">Not in master</span>
          )}
        </label>
        <input
          type="text"
          maxLength={6}
          name="pincode"
          value={pincode}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={handlePincodeChange}
          placeholder="6-digit Pincode"
          className={`w-full px-3.5 py-2.5 border rounded-xl text-black text-xs font-mono placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] ${
            readOnly
              ? "bg-slate-50 border-slate-200 cursor-default"
              : "bg-white border-slate-300"
          }`}
        />
      </div>

      {/* City */}
      <div>
        <label className={labelClass}>City</label>
        <input
          type="text"
          name="city"
          value={city}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={(e) => onUpdate({ city: e.target.value })}
          placeholder="Auto from Pincode"
          className={`w-full px-3.5 py-2.5 border rounded-xl text-black text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] ${
            readOnly
              ? "bg-slate-50 border-slate-200 cursor-default"
              : "bg-white border-slate-300"
          }`}
        />
      </div>

      {/* District */}
      <div>
        <label className={labelClass}>District</label>
        <input
          type="text"
          name="district"
          value={district}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={(e) => onUpdate({ district: e.target.value })}
          placeholder="Auto from Pincode"
          className={`w-full px-3.5 py-2.5 border rounded-xl text-black text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] ${
            readOnly
              ? "bg-slate-50 border-slate-200 cursor-default"
              : "bg-white border-slate-300"
          }`}
        />
      </div>

      {/* State */}
      <div>
        <label className={labelClass}>State</label>
        <input
          type="text"
          name="state"
          value={state}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={(e) => onUpdate({ state: e.target.value })}
          placeholder="Auto from Pincode"
          className={`w-full px-3.5 py-2.5 border rounded-xl text-black text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] ${
            readOnly
              ? "bg-slate-50 border-slate-200 cursor-default"
              : "bg-white border-slate-300"
          }`}
        />
      </div>

      {/* Country */}
      <div>
        <label className={labelClass}>Country</label>
        <input
          type="text"
          name="country"
          value={country}
          readOnly={readOnly}
          disabled={readOnly}
          onChange={(e) => onUpdate({ country: e.target.value })}
          placeholder="Auto from Pincode"
          className={`w-full px-3.5 py-2.5 border rounded-xl text-black text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A7146] ${
            readOnly
              ? "bg-slate-50 border-slate-200 cursor-default"
              : "bg-white border-slate-300"
          }`}
        />
      </div>
    </>
  );
}
