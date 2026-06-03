"use client";

import { useEffect, useState } from "react";
import { PrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";

const solanaConnectors =
  typeof window !== "undefined"
    ? toSolanaWalletConnectors({ shouldAutoConnect: true })
    : undefined;

export default function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  if (!privyAppId) return null;

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        appearance: {
          accentColor: "#121212",
          theme: "#FFFFFF",
          showWalletLoginFirst: false,
          logo: "/assets/logo.svg",
          walletChainType: "solana-only",
          walletList: ["detected_solana_wallets", "phantom", "solflare"],
        },
        loginMethods: ["email", "google", "twitter", "wallet"],
        embeddedWallets: {
          showWalletUIs: true,
          ethereum: { createOnLogin: "off" },
          solana: { createOnLogin: "users-without-wallets" },
        },
        externalWallets: {
          solana: { connectors: solanaConnectors },
        },
      }}
    >
      {children}
    </PrivyProvider>
  );
}
