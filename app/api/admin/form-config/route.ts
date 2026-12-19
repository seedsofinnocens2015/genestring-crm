import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { connectDB } from "@/lib/mongodb";
import { FormConfig } from "@/models/FormConfig";
import { DEFAULT_FORM_FIELDS } from "@/lib/defaultFormFields";
import { SUB_DISPOSITIONS_MAP } from "@/lib/leadOptions";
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
      if (!config.subDispositionMappings || Object.keys(config.subDispositionMappings).length === 0) {
        config.subDispositionMappings = { ...SUB_DISPOSITIONS_MAP };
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

      // Migrate legacy Section 3 fields to the new Clinical & Test Information fields
      if (Array.isArray(config.fields)) {
        const legacySec3Ids = new Set([
          "lookingForTreatment",
          "treatmentRequirements",
          "preConditions",
          "surgeryDetails",
        ]);
        const newSec3Defaults = DEFAULT_FORM_FIELDS.filter((f) => f.section === 3);
        const existingIds = new Set(config.fields.map((f: any) => f.id));
        const hasLegacy = config.fields.some((f: any) => legacySec3Ids.has(f.id));
        const missingNew = newSec3Defaults.some((f) => !existingIds.has(f.id));
        const profileDefault = newSec3Defaults.find((f) => f.id === "profileTestName");
        const needsSec3TypeSync = config.fields.some(
          (f: any) =>
            (f.id === "profileTestName" &&
              (f.type !== "select" || !Array.isArray(f.options) || f.options.length === 0)) ||
            (f.id === "testName" && f.type !== "checkbox")
        );

        if (hasLegacy || missingNew || needsSec3TypeSync) {
          const withoutLegacy = config.fields
            .filter((f: any) => !legacySec3Ids.has(f.id))
            .map((f: any) => {
              if (
                f.id === "profileTestName" &&
                (f.type !== "select" || !Array.isArray(f.options) || f.options.length === 0)
              ) {
                return {
                  ...f,
                  type: "select",
                  options: profileDefault?.options || [],
                };
              }
              if (f.id === "testName" && f.type !== "checkbox") {
                return { ...f, type: "checkbox" };
              }
              return f;
            });
          const remainingIds = new Set(withoutLegacy.map((f: any) => f.id));
          const toInsert = newSec3Defaults.filter((f) => !remainingIds.has(f.id));
          const migratedFields = [...withoutLegacy, ...toInsert];
          config.fields = migratedFields;
          await FormConfig.updateOne(
            { _id: config._id },
            { $set: { fields: migratedFields } }
          );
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

    const cachedCfg = getFormConfigServerCache();
    if (cachedCfg && Date.now() - cachedCfg.timestamp < 10 * 60 * 1000) {
      return NextResponse.json({ config: cachedCfg.data }, { headers: { "X-Cache": "HIT" } });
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

    const cachedCfg = getFormConfigServerCache();
    if (cachedCfg && Date.now() - cachedCfg.timestamp < 10 * 60 * 1000) {
      return NextResponse.json({ config: cachedCfg.data }, { headers: { "X-Cache": "HIT" } });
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
