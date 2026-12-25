import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { connectDB } from "@/lib/mongodb";
import { FormConfig } from "@/models/FormConfig";
import { DEFAULT_FORM_FIELDS } from "@/lib/defaultFormFields";
import {
  SAMPLE_COLLECTION_SLOTS,
  SUB_DISPOSITIONS,
  SUB_DISPOSITIONS_MAP,
} from "@/lib/leadOptions";
import {
  getFormConfigServerCache,
  setFormConfigServerCache,
  invalidateFormConfigServerCache,
} from "@/lib/cacheInvalidation";

export const dynamic = "force-dynamic";

const JWT_SECRET = process.env.JWT_SECRET || "default_jwt_secret_key";

async function verifyAuth() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    return decoded;
  } catch {
    return null;
  }
}

const DEFAULT_SECTIONS: { id: 1 | 2 | 3 | 4; title: string }[] = [
  { id: 1, title: "1. Lead Date, Contact & Caller" },
  { id: 2, title: "2. Patient & Family Profile" },
  { id: 3, title: "3. Clinical & Test Information" },
  { id: 4, title: "4. Disposition, Appointments & Follow-up" },
];

// GET /api/admin/form-config - Fetch dynamic form configuration
export async function GET() {
  try {
    const session = await verifyAuth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cachedCfg = getFormConfigServerCache();
    if (cachedCfg && Date.now() - cachedCfg.timestamp < 10 * 60 * 1000) {
      return NextResponse.json({ config: cachedCfg.data }, { headers: { "X-Cache": "HIT" } });
    }

    await connectDB();

    let config = await FormConfig.findOne().lean();

    if (!config) {
      // Initialize with default configuration
      const created = await FormConfig.create({
        version: 1,
        sections: DEFAULT_SECTIONS,
        fields: DEFAULT_FORM_FIELDS,
        subDispositionMappings: { ...SUB_DISPOSITIONS_MAP },
        updatedBy: "System Default",
      });
      config = created.toObject();
    } else {
      const currentMappings = config.subDispositionMappings as Record<string, any> | undefined;
      const isLegacySubDispMappings =
        !currentMappings ||
        Object.keys(currentMappings).length === 0 ||
        Boolean(currentMappings["Surgery confirmed"]) ||
        Boolean(currentMappings["Teleconsultation Booked"]) ||
        currentMappings["Ringing"]?.validStatus === "NA" ||
        currentMappings["Appointment Cancelled"]?.disposition === "Contacted" ||
        !currentMappings["Fresh Lead"];

      if (isLegacySubDispMappings) {
        config.subDispositionMappings = { ...SUB_DISPOSITIONS_MAP };
        if (Array.isArray(config.fields)) {
          config.fields = config.fields.map((f: any) =>
            f.id === "subDispositions"
              ? {
                  ...f,
                  options: [...SUB_DISPOSITIONS],
                  subDispositionMappings: { ...SUB_DISPOSITIONS_MAP },
                }
              : f
          );
        }
        await FormConfig.updateOne(
          { _id: config._id },
          {
            $set: {
              subDispositionMappings: config.subDispositionMappings,
              fields: config.fields,
            },
          }
        );
        invalidateFormConfigServerCache();
      }
      if (Array.isArray(config.sections)) {
        const hasOldSec3 = config.sections.some(
          (s: any) => s.id === 3 && /surgical|surgery/i.test(s.title || "")
        );
        if (hasOldSec3) {
          config.sections = config.sections.map((s: any) =>
            s.id === 3 ? { ...s, title: "3. Clinical & Test Information" } : s
          );
          await FormConfig.updateOne(
            { _id: config._id, "sections.id": 3 },
            { $set: { "sections.$.title": "3. Clinical & Test Information" } }
          );
        }
      }

      // Migrate legacy fields & sync system field schema updates
      if (Array.isArray(config.fields)) {
        const legacyFieldIds = new Set([
          "lookingForTreatment",
          "treatmentRequirements",
          "preConditions",
          "surgeryDetails",
          "teleconsultationSlot",
          "consultationCharges",
          "surgeryDate",
          "surgeryCost",
          "surgeryPaymentReceived",
        ]);
        const newSystemIds = new Set([
          "patientAddress",
          "pincode",
          "city",
          "district",
          "state",
          "country",
          "offeredPrice",
          "discountPercent",
          "sampleCollectionDate",
          "sampleCollectionTimeSlot",
        ]);
        const renamedLabels: Record<string, string> = {
          date: "Lead Created Date (DD-MMM-YY)",
          spouseName: "Patient 2 / 2nd Profile",
          spouseAge: "Patient 2 / 2nd Profile Age (2 Digits)",
          sampleCollectionTimeSlot: "Appointment Booking Slot (Drop Down)",
        };
        const existingIds = new Set(config.fields.map((f: any) => f.id));
        const hasLegacy = config.fields.some((f: any) => legacyFieldIds.has(f.id));
        const missingNew = DEFAULT_FORM_FIELDS.some((f) => !existingIds.has(f.id));
        const profileDefault = DEFAULT_FORM_FIELDS.find((f) => f.id === "profileTestName");
        const needsRename = config.fields.some(
          (f: any) => renamedLabels[f.id] && f.label !== renamedLabels[f.id]
        );
        const needsSec3TypeSync = config.fields.some(
          (f: any) =>
            (f.id === "profileTestName" &&
              (f.type !== "checkbox" || !Array.isArray(f.options) || f.options.length === 0)) ||
            (f.id === "testName" && f.type !== "checkbox") ||
            (f.id === "discountPercent" && f.readOnly === true) ||
            (f.id === "sampleCollectionTimeSlot" &&
              (!Array.isArray(f.options) ||
                f.options.includes("06:00 AM - 07:00 AM") ||
                !f.options.includes("20:00 - 20:30")))
        );

        if (hasLegacy || missingNew || needsRename || needsSec3TypeSync) {
          const withoutLegacy = config.fields
            .filter((f: any) => !legacyFieldIds.has(f.id))
            .map((f: any) => {
              let updated = renamedLabels[f.id] ? { ...f, label: renamedLabels[f.id] } : f;
              if (
                updated.id === "profileTestName" &&
                (updated.type !== "checkbox" ||
                  !Array.isArray(updated.options) ||
                  updated.options.length === 0)
              ) {
                updated = {
                  ...updated,
                  type: "checkbox",
                  options: profileDefault?.options || [],
                };
              }
              if (updated.id === "testName" && updated.type !== "checkbox") {
                updated = { ...updated, type: "checkbox" };
              }
              if (updated.id === "discountPercent" && updated.readOnly === true) {
                updated = {
                  ...updated,
                  readOnly: false,
                  placeholder: "Enter discount % or auto",
                };
              }
              if (
                updated.id === "sampleCollectionTimeSlot" &&
                (!Array.isArray(updated.options) ||
                  updated.options.includes("06:00 AM - 07:00 AM") ||
                  !updated.options.includes("20:00 - 20:30"))
              ) {
                updated = { ...updated, options: [...SAMPLE_COLLECTION_SLOTS] };
              }
              return updated;
            });
          const remainingIds = new Set(withoutLegacy.map((f: any) => f.id));
          const toInsert = DEFAULT_FORM_FIELDS.filter(
            (f) => !remainingIds.has(f.id) || (newSystemIds.has(f.id) && !remainingIds.has(f.id))
          );
          const migratedFields = [...withoutLegacy, ...toInsert];
          config.fields = migratedFields;
          await FormConfig.updateOne(
            { _id: config._id },
            { $set: { fields: migratedFields } }
          );
          invalidateFormConfigServerCache();
        }
      }
    }

    setFormConfigServerCache(config);

    return NextResponse.json({ config });
  } catch (error: any) {
    console.error("Error fetching form-config:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch form configuration" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/form-config - Update fields order, sections, dropdown options, new fields
export async function PUT(req: Request) {
  try {
    const session = await verifyAuth();
    if (!session || (session.role !== "admin" && session.role !== "team_leader")) {
      return NextResponse.json(
        { error: "Access denied. Only Admin or Team Leader can edit form fields." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { fields, sections, subDispositionMappings } = body;

    if (!Array.isArray(fields)) {
      return NextResponse.json(
        { error: "Invalid payload: fields must be an array" },
        { status: 400 }
      );
    }

    await connectDB();

    const updateData: any = {
      fields,
      version: Date.now(),
      updatedBy: `${session.name || "User"} (${session.role})`,
    };

    if (sections && Array.isArray(sections)) {
      updateData.sections = sections;
    }

    if (subDispositionMappings && typeof subDispositionMappings === "object") {
      updateData.subDispositionMappings = subDispositionMappings;
    }

    const config = await FormConfig.findOneAndUpdate(
      {},
      { $set: updateData },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    invalidateFormConfigServerCache();

    return NextResponse.json({
      message: "Form configuration saved successfully",
      config,
    });
  } catch (error: any) {
    console.error("Error updating form-config:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update form configuration" },
      { status: 500 }
    );
  }
}

// POST /api/admin/form-config/reset - Reset to default fields if needed
export async function POST(req: Request) {
  try {
    const session = await verifyAuth();
    if (!session || (session.role !== "admin" && session.role !== "team_leader")) {
      return NextResponse.json(
        { error: "Access denied. Only Admin or Team Leader can reset form fields." },
        { status: 403 }
      );
    }

    await connectDB();

    let config = await FormConfig.findOne();
    if (!config) {
      config = new FormConfig({
        version: 1,
        sections: DEFAULT_SECTIONS,
        fields: DEFAULT_FORM_FIELDS,
        subDispositionMappings: { ...SUB_DISPOSITIONS_MAP },
        updatedBy: `Reset by ${session.name || "Admin"}`,
      });
    } else {
      config.sections = DEFAULT_SECTIONS;
      config.fields = DEFAULT_FORM_FIELDS;
      config.subDispositionMappings = { ...SUB_DISPOSITIONS_MAP };
      config.version = (config.version || 1) + 1;
      config.updatedBy = `Reset by ${session.name || "Admin"}`;
    }

    await config.save();
    invalidateFormConfigServerCache();

    return NextResponse.json({
      message: "Form configuration reset to default successfully",
      config,
    });
  } catch (error: any) {
    console.error("Error resetting form-config:", error);
    return NextResponse.json(
      { error: error.message || "Failed to reset form configuration" },
      { status: 500 }
    );
  }
}
