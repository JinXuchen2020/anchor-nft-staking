import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) {
    return NextResponse.json(
      { error: "User wallet not authenticated" },
      { status: 401 }
    );
  }
  return NextResponse.json({
    content:
      "This is protected content. You can access this content because you are signed in with your Solana Wallet.",
  });
}
