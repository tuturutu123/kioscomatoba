import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const auth = await authorize();
  if (!auth.ok) {
    return NextResponse.json({ authenticated: false }, { status: auth.status });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: auth.user.sub,
      name: auth.user.name,
      email: auth.user.email,
      role: auth.user.role,
    },
  });
}
