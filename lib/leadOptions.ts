export const LOCATIONS = [
  "Delhi MN",
  "Ghaziabad",
  "Gurgaon",
  "Lucknow",
  "Kolkata",
  "Meerut",
  "Other",
];

export const TREATMENTS = [
  "Abdominal Pain",
  "Adenomyosis",
  "Azoospermia",
  "Endometriosis",
  "Fibroids",
  "Gynec",
  "Hysteroscopy/Uterus Removal",
  "IVF",
  "Laparoscopy",
  "Sperm Donor",
  "Uterus - Related Concerns",
  "HSG",
  "Cyst",
  "Other",
];

export const LEAD_SOURCES = [
  "Google Ads",
  "Meta Ads",
  "Website",
  "WhatsApp",
  "WhatsApp Call",
  "Phone Call",
  "Doctor Referral"
];

export const DISPOSITIONS = [
  "Fresh Lead",
  "Converted",
  "Contacted",
  "Contact Attempt",
  "Closed",
];

export const VALID_STATUS_LIST = [
  "Valid",
  "Invalid",
  "Follow Up",
];

export const SUB_DISPOSITIONS_MAP: Record<
  string,
  { disposition: string; validStatus: string }
> = {
  "Fresh Lead": {
    disposition: "Fresh Lead",
    validStatus: "Follow Up",
  },
  "Callback_Appointment": {
    disposition: "Contacted",
    validStatus: "Valid",
  },
  "Appointment Cancelled": {
    disposition: "Closed",
    validStatus: "Valid",
  },
  "Ringing": {
    disposition: "Contact Attempt",
    validStatus: "Follow Up",
  },
  "Busy": {
    disposition: "Contact Attempt",
    validStatus: "Follow Up",
  },
  "Switched off": {
    disposition: "Contact Attempt",
    validStatus: "Follow Up",
  },
  "Callback_First pitch": {
    disposition: "Contact Attempt",
    validStatus: "Follow Up",
  },
  "Not reachable": {
    disposition: "Contact Attempt",
    validStatus: "Follow Up",
  },
  "Sample Collected": {
    disposition: "Converted",
    validStatus: "Valid",
  },
  "Visited Centre": {
    disposition: "Converted",
    validStatus: "Valid",
  },
  "Appointment Booked": {
    disposition: "Converted",
    validStatus: "Valid",
  },
  "Lab Test - General Enquiry": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Invalid Number": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Job Enquiry": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Junk": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Language Barrier": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Not contactable Attempt done": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Not Interested Competition": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Others": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Sample not Collected by Phlebo": {
    disposition: "Closed",
    validStatus: "Valid",
  },
  "Non Serviceable Area": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Not Looking for Tests - Clicked by Mistake": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Not Looking for Tests - Medicine Enquiry": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
  "Rejected for Collection by Ops": {
    disposition: "Closed",
    validStatus: "Invalid",
  },
};

export const SUB_DISPOSITIONS = Object.keys(SUB_DISPOSITIONS_MAP);

export const TELECONSULTATION_SLOTS = [
  "09:00 AM - 09:30 AM",
  "09:30 AM - 10:00 AM",
  "10:00 AM - 10:30 AM",
  "10:30 AM - 11:00 AM",
  "11:00 AM - 11:30 AM",
  "11:30 AM - 12:00 PM",
  "12:00 PM - 12:30 PM",
  "12:30 PM - 01:00 PM",
  "01:00 PM - 01:30 PM",
  "01:30 PM - 02:00 PM",
  "02:00 PM - 02:30 PM",
  "02:30 PM - 03:00 PM",
  "03:00 PM - 03:30 PM",
  "03:30 PM - 04:00 PM",
  "04:00 PM - 04:30 PM",
  "04:30 PM - 05:00 PM",
  "05:00 PM - 05:30 PM",
  "05:30 PM - 06:00 PM",
  "06:00 PM - 06:30 PM",
  "06:30 PM - 07:00 PM",
  "07:00 PM - 07:30 PM",
  "07:30 PM - 08:00 PM",
];

export const SAMPLE_COLLECTION_SLOTS = [
  "06:00 - 06:30",
  "06:30 - 07:00",
  "07:00 - 07:30",
  "07:30 - 08:00",
  "08:00 - 08:30",
  "08:30 - 09:00",
  "09:00 - 09:30",
  "09:30 - 10:00",
  "10:00 - 10:30",
  "10:30 - 11:00",
  "11:00 - 11:30",
  "11:30 - 12:00",
  "12:00 - 12:30",
  "12:30 - 13:00",
  "13:00 - 13:30",
  "13:30 - 14:00",
  "14:00 - 14:30",
  "14:30 - 15:00",
  "15:00 - 15:30",
  "15:30 - 16:00",
  "16:00 - 16:30",
  "16:30 - 17:00",
  "17:00 - 17:30",
  "17:30 - 18:00",
  "18:00 - 18:30",
  "18:30 - 19:00",
  "19:00 - 19:30",
  "19:30 - 20:00",
  "20:00 - 20:30",
];

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Converts YYYY-MM-DD -> DD-MMM-YY (e.g. 2026-09-26 -> 26-Sep-26)
export function formatDateToDDMMMYY(isoStr: string): string {
  if (!isoStr) return "";
  const parts = isoStr.split("-");
  if (parts.length !== 3) return isoStr;
  const year = parts[0].slice(-2);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parts[2].padStart(2, "0");
  const mmm = MONTH_NAMES[monthIdx] || parts[1];
  return `${day}-${mmm}-${year}`;
}

// Converts DD-MMM-YY -> YYYY-MM-DD for native HTML date input
export function parseDDMMMYYToISO(formattedDate: string): string {
  if (!formattedDate) return "";
  const parts = formattedDate.split("-");
  if (parts.length !== 3) return "";
  const monthIdx = MONTH_NAMES.findIndex(
    (m) => m.toLowerCase() === parts[1].toLowerCase()
  );
  if (monthIdx === -1) return "";
  const monthStr = String(monthIdx + 1).padStart(2, "0");
  const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
  const day = parts[0].padStart(2, "0");
  return `${year}-${monthStr}-${day}`;
}

/**
 * Universal date normaliser → always returns DD-MMM-YY string.
 * Handles:
 *   - Excel serial number  e.g. 46245
 *   - DD-MMM-YY            e.g. 28-Sep-26
 *   - DD-MMM-YYYY          e.g. 28-Sep-2026
 *   - DD-MM-YYYY           e.g. 15-09-2026
 *   - YYYY-MM-DD           e.g. 2026-09-15
 *   - ISO timestamp        e.g. 2026-09-15T10:30:00+05:30
 */
export function parseAnyDateToDDMMMYY(raw: any): string {
  if (!raw && raw !== 0) return "";
  const str = String(raw).trim();
  if (!str) return "";

  // 1. Excel serial number (pure integer, typically > 25000)
  const asNum = Number(str);
  if (!isNaN(asNum) && asNum > 25000 && asNum < 60000 && !str.includes("-") && !str.includes("/")) {
    const d = new Date((asNum - (25567 + 2)) * 86400 * 1000);
    if (!isNaN(d.getTime())) {
      const yr = String(d.getFullYear()).slice(-2);
      const dy = String(d.getDate()).padStart(2, "0");
      const mmm = MONTH_NAMES[d.getMonth()];
      return `${dy}-${mmm}-${yr}`;
    }
  }

  // 2. DD-MMM-YY or DD-MMM-YYYY  (e.g. 28-Sep-26 or 28-Sep-2026)
  const ddMMMYY = /^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/.exec(str);
  if (ddMMMYY) {
    const day = ddMMMYY[1].padStart(2, "0");
    const mmm = ddMMMYY[2].charAt(0).toUpperCase() + ddMMMYY[2].slice(1).toLowerCase();
    const yr = ddMMMYY[3].length === 4 ? ddMMMYY[3].slice(-2) : ddMMMYY[3];
    return `${day}-${mmm}-${yr}`;
  }

  // 3. DD-MM-YYYY or DD/MM/YYYY  (e.g. 15-09-2026 or 15/09/2026)
  const ddMMYYYY = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(str);
  if (ddMMYYYY) {
    const day = ddMMYYYY[1].padStart(2, "0");
    const monthIdx = parseInt(ddMMYYYY[2], 10) - 1;
    const yr = ddMMYYYY[3].slice(-2);
    const mmm = MONTH_NAMES[monthIdx] || ddMMYYYY[2];
    return `${day}-${mmm}-${yr}`;
  }

  // 4. YYYY-MM-DD  (e.g. 2026-09-15)
  const yyyyMMDD = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (yyyyMMDD) {
    const yr = yyyyMMDD[1].slice(-2);
    const monthIdx = parseInt(yyyyMMDD[2], 10) - 1;
    const day = yyyyMMDD[3];
    const mmm = MONTH_NAMES[monthIdx] || yyyyMMDD[2];
    return `${day}-${mmm}-${yr}`;
  }

  // 5. Try JS Date parse for ISO / other formats
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const yr = String(d.getFullYear()).slice(-2);
    const dy = String(d.getDate()).padStart(2, "0");
    const mmm = MONTH_NAMES[d.getMonth()];
    return `${dy}-${mmm}-${yr}`;
  }

  // Fallback: return as-is
  return str;
}

// Extracts Month (MMM-YY) from any supported date string
export function getMonthFromDate(dateStr: string): string {
  if (!dateStr) return "";
  const normalized = parseAnyDateToDDMMMYY(dateStr);
  if (!normalized) return "";
  // normalized is now always DD-MMM-YY
  const parts = normalized.split("-");
  if (parts.length === 3 && MONTH_NAMES.includes(parts[1])) {
    return `${parts[1]}-${parts[2]}`;
  }
  return "";
}

// Today formatted in DD-MMM-YY
export function getTodayDDMMMYY(): string {
  const d = new Date();
  const year = String(d.getFullYear()).slice(-2);
  const day = String(d.getDate()).padStart(2, "0");
  const mmm = MONTH_NAMES[d.getMonth()];
  return `${day}-${mmm}-${year}`;
}

// Current month formatted in MMM-YY
export function getCurrentMonthMMMYY(): string {
  const d = new Date();
  const year = String(d.getFullYear()).slice(-2);
  const mmm = MONTH_NAMES[d.getMonth()];
  return `${mmm}-${year}`;
}

// Real-time timestamp formatted e.g. "26-Sep-26, 02:22 PM"
export function getFormattedTimestamp(dateObj: Date = new Date()): string {
  const day = String(dateObj.getDate()).padStart(2, "0");
  const mmm = MONTH_NAMES[dateObj.getMonth()];
  const year = String(dateObj.getFullYear()).slice(-2);

  let hours = dateObj.getHours();
  const minutes = String(dateObj.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12; // 0 hour should be 12
  const strHours = String(hours).padStart(2, "0");

  return `${day}-${mmm}-${year}, ${strHours}:${minutes} ${ampm}`;
}

import {
  invalidateDashboardStatsClientCache,
  invalidateLeadsCache,
} from "./leadsCache";

// Trigger real-time sync across open tabs and inside the active session
export function notifyLeadUpdated() {
  if (typeof window !== "undefined") {
    try {
      invalidateLeadsCache();
      invalidateDashboardStatsClientCache();
      localStorage.setItem("surgical_crm_leads_updated", Date.now().toString());
      window.dispatchEvent(new Event("lead_updated"));
    } catch {
      // ignore storage errors
    }
  }
}
