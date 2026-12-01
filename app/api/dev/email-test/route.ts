import { NextResponse } from "next/server";
import { notifyNewListing } from "@/lib/email/notify";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await notifyNewListing({
    id: "test-123",
    title: "Test listing <b>escaped</b>",
    price: 15000,
    sellerName: "Test Seller",
  });
  return NextResponse.json({ sent: true });
}