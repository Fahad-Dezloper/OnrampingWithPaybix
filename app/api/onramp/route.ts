import { NextRequest, NextResponse } from "next/server";

// Paybis API integration.
// Docs: https://docs.payb.is/docs/about-us
// Set PAYBIS_API_KEY + NEXT_PUBLIC_PAYBIS_PARTNER_ID in .env to enable.
//
// Request flow:
//  POST /api/onramp → calls Paybis /processing/v2/request/crypto-purchase
//  → returns { widgetUrl } to embed in an iframe

export async function POST(req: NextRequest) {
  const apiKey = process.env.PAYBIS_API_KEY;
  const partnerId = process.env.NEXT_PUBLIC_PAYBIS_PARTNER_ID;

  if (!apiKey || !partnerId) {
    return NextResponse.json(
      { error: "Paybis not configured. Set PAYBIS_API_KEY and NEXT_PUBLIC_PAYBIS_PARTNER_ID in .env." },
      { status: 503 }
    );
  }

  const body = await req.json();
  const { walletAddress, email } = body as {
    walletAddress: string;
    email?: string;
  };

  if (!walletAddress) {
    return NextResponse.json({ error: "walletAddress is required" }, { status: 400 });
  }

  // Detect client IP (forwarded by Vercel / proxies)
  const userIp =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1";

  try {
    const paybisRes = await fetch(
      "https://api.paybis.com/public/processing/v2/request/crypto-purchase",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Processing-Key": apiKey,
        },
        body: JSON.stringify({
          userIp,
          ...(email ? { email } : {}),
          locale: "en",
          processingFlow: "deposit",
          cryptoCurrencyCode: "USDC",
          blockchainNetwork: "SOL",
          walletAddress,
        }),
      }
    );

    if (!paybisRes.ok) {
      const err = await paybisRes.text();
      console.error("Paybis API error:", err);
      return NextResponse.json(
        { error: "Failed to create Paybis request" },
        { status: 502 }
      );
    }

    const data = await paybisRes.json();

    // Paybis returns a requestId; construct the widget URL
    const requestId = data.requestId ?? data.id ?? data.data?.requestId;
    if (!requestId) {
      return NextResponse.json({ error: "No requestId from Paybis" }, { status: 502 });
    }

    const widgetUrl =
      `https://widget.paybis.com/?requestId=${requestId}&partnerId=${partnerId}`;

    return NextResponse.json({ widgetUrl });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
