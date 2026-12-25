"use client";

import React from "react";
import { Hash } from "lucide-react";

interface LeadTableCellProps {
  colId: string;
  lead: any;
  leadId: string;
}

export function renderLeadTableCell({ colId, lead }: LeadTableCellProps) {
  switch (colId) {
    case "patientName":
      return (
        <td key={colId} className="px-4 py-3.5 font-semibold text-black group-hover:text-[#2A7146] transition-colors">
          {lead.patientName || "-"}
        </td>
      );

    case "patientAge":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.patientAge || "-"}
        </td>
      );

    case "location":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.location || lead.otherCity || "-"}
        </td>
      );

    case "patientAddress":
      return (
        <td key={colId} className="px-4 py-3.5 text-black truncate max-w-[200px]" title={lead.patientAddress}>
          {lead.patientAddress || "-"}
        </td>
      );

    case "pincode":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.pincode || "-"}
        </td>
      );

    case "city":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.city || "-"}
        </td>
      );

    case "district":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.district || "-"}
        </td>
      );

    case "state":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.state || "-"}
        </td>
      );

    case "country":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.country || "-"}
        </td>
      );

    case "spouseName":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.spouseName || "-"}
        </td>
      );

    case "spouseAge":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-gray-500">
          {lead.spouseAge || "-"}
        </td>
      );

    case "date":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.date || lead.dateOfLead || "-"}
        </td>
      );

    case "leadTimestamp":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-[#2A7146] text-[11px]">
          {lead.leadTimestamp ||
            (lead.createdAt
              ? new Date(lead.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
              : lead.date || "-")}
        </td>
      );

    case "mobileNumber":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.mobileNumber || lead.phoneNumber || "-"}
        </td>
      );

    case "alternateNumber":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-gray-500">
          {lead.alternateNumber || "-"}
        </td>
      );

    case "callerName":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.callerName || "-"}
        </td>
      );

    case "leadSource":
      return (
        <td key={colId} className="px-4 py-3.5 text-gray-500">
          {lead.leadSource || "-"}
        </td>
      );

    case "referredBy":
      return (
        <td key={colId} className="px-4 py-3.5 text-gray-500">
          {lead.referredBy || "-"}
        </td>
      );

    case "profileTestName":
      return (
        <td key={colId} className="px-4 py-3.5 text-black font-medium truncate max-w-[160px]" title={lead.profileTestName}>
          {lead.profileTestName || "-"}
        </td>
      );

    case "testName":
      return (
        <td key={colId} className="px-4 py-3.5 text-black font-medium truncate max-w-[160px]" title={lead.testName}>
          {lead.testName || "-"}
        </td>
      );

    case "testCount":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.testCount || "-"}
        </td>
      );

    case "testPrice":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.testPrice || "-"}
        </td>
      );

    case "totalTestPrice":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono font-semibold text-black">
          {lead.totalTestPrice ? `₹${lead.totalTestPrice}` : "-"}
        </td>
      );

    case "offeredPrice":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono font-semibold text-[#2A7146]">
          {lead.offeredPrice ? `₹${lead.offeredPrice}` : "-"}
        </td>
      );

    case "discountPercent":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono font-bold text-[#2A7146]">
          {lead.discountPercent || "-"}
        </td>
      );

    case "lookingForTreatment":
      return (
        <td key={colId} className="px-4 py-3.5 text-black font-medium">
          {lead.lookingForTreatment || lead.treatmentRequired || lead.treatment || "-"}
        </td>
      );

    case "treatmentRequirements":
      return (
        <td key={colId} className="px-4 py-3.5 text-gray-500 truncate max-w-[160px]" title={lead.treatmentRequirements || lead.treatmentRequired}>
          {lead.treatmentRequirements || lead.treatmentRequired || "-"}
        </td>
      );

    case "preConditions":
      return (
        <td key={colId} className="px-4 py-3.5 text-gray-500 truncate max-w-[160px]" title={lead.preConditions || lead.preCondition}>
          {lead.preConditions || lead.preCondition || "-"}
        </td>
      );

    case "surgeryDetails":
      return (
        <td key={colId} className="px-4 py-3.5 text-gray-500 truncate max-w-[160px]" title={lead.surgeryDetails || lead.surgicalData}>
          {lead.surgeryDetails || lead.surgicalData || "-"}
        </td>
      );

    case "followUpDate":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.followUpDate || lead.followUpDates || "-"}
        </td>
      );

    case "subDispositions":
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead.subDispositions || lead.subDisposition || "-"}
        </td>
      );

    case "dispositions":
      return (
        <td key={colId} className="px-4 py-3.5">
          {lead.dispositions || lead.disposition ? (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#2A7146]/10 text-[#2A7146] border border-[#2A7146]/20">
              {lead.dispositions || lead.disposition}
            </span>
          ) : (
            "-"
          )}
        </td>
      );

    case "validStatus":
      return (
        <td key={colId} className="px-4 py-3.5">
          {lead.validStatus ? (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                lead.validStatus === "Valid"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : lead.validStatus === "Invalid"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : lead.validStatus === "Follow Up"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-slate-100 text-gray-600 border-slate-200"
              }`}
            >
              {lead.validStatus}
            </span>
          ) : (
            "-"
          )}
        </td>
      );

    case "appointmentDate":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.appointmentDate || "-"}
        </td>
      );

    case "appointmentMonth":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-gray-500">
          {lead.appointmentMonth || "-"}
        </td>
      );

    case "sampleCollectionDate":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.sampleCollectionDate || "-"}
        </td>
      );

    case "sampleCollectionTimeSlot":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.sampleCollectionTimeSlot || "-"}
        </td>
      );

    case "teleconsultationSlot":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.teleconsultationSlot || lead.appointmentSlot || "-"}
        </td>
      );

    case "consultationCharges":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-emerald-700">
          {lead.consultationCharges || lead.teleConsultationCharges
            ? `₹${lead.consultationCharges || lead.teleConsultationCharges}`
            : "-"}
        </td>
      );

    case "surgeryDate":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-black">
          {lead.surgeryDate || "-"}
        </td>
      );

    case "surgeryCost":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-[#2A7146] font-semibold">
          {lead.surgeryCost ? `₹${lead.surgeryCost}` : "-"}
        </td>
      );

    case "surgeryPaymentReceived":
      return (
        <td key={colId} className="px-4 py-3.5 font-mono text-emerald-700">
          {lead.surgeryPaymentReceived || lead.surgeryReceipt
            ? `₹${lead.surgeryPaymentReceived || lead.surgeryReceipt}`
            : "-"}
        </td>
      );

    case "notes":
      return (
        <td key={colId} className="px-4 py-3.5 text-gray-500 truncate max-w-[200px]" title={lead.notes}>
          {lead.notes || "-"}
        </td>
      );

    default:
      return (
        <td key={colId} className="px-4 py-3.5 text-black">
          {lead[colId] || "-"}
        </td>
      );
  }
}
