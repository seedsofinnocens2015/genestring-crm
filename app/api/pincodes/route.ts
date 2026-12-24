import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { lookupPincode } from "@/lib/pincodeMaster";

const JWT_SECRET = process.env.JWT_SECRET || "default_jwt_secret_key";

export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
      jwt.verify(token, JWT_SECRET);
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const pincodeParam = req.nextUrl.searchParams.get("pincode") || "";
    const cleaned = pincodeParam.replace(/\D/g, "").trim();

    if (cleaned.length !== 6) {
      return NextResponse.json(
        { found: false, error: "Please provide a valid 6-digit pincode" },
        { status: 400 }
      );
    }

    const result = lookupPincode(cleaned);
    if (!result) {
      return NextResponse.json(
        { found: false, pincode: cleaned },
        {
          headers: {
            "Cache-Control": "private, max-age=3600",
          },
        }
      );
    }

    return NextResponse.json(
      { found: true, ...result },
      {
        headers: {
          "Cache-Control": "private, max-age=86400",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/pincodes error:", error);
    return NextResponse.json(
      { error: "Failed to lookup pincode" },
      { status: 500 }
    );
  }
}
