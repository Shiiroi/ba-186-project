import { NextResponse } from "next/server";
import { getCurrentUser, handleApiError } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized or offboarded session." },
        { status: 401 }
      );
    }
    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err);
  }
}
