import { NextResponse } from "next/server";
import { getSeal } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const seal = await getSeal();
  if (!seal.image || !seal.mime) {
    return new NextResponse("No company seal yet", { status: 404 });
  }
  return new NextResponse(Buffer.from(seal.image), {
    headers: {
      "Content-Type": seal.mime,
      "Cache-Control": "private, max-age=60",
    },
  });
}
