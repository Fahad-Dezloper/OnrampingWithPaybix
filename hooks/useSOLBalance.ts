"use client";

import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { createSharedBalance } from "./sharedBalance";

interface SolData {
  balance: number;
  solPrice: number | null;
}

async function fetchSOLBalance(walletAddress: string): Promise<SolData> {
  const rpcUrl =
    process.env.NEXT_PUBLIC_RPC_URL || "https://api.mainnet-beta.solana.com";
  const connection = new Connection(rpcUrl, "confirmed");
  const pubkey = new PublicKey(walletAddress);

  const [lamports, priceRes] = await Promise.all([
    connection.getBalance(pubkey),
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd")
      .then((r) => r.json())
      .catch(() => null),
  ]);

  return {
    balance: lamports / LAMPORTS_PER_SOL,
    solPrice: priceRes?.solana?.usd ?? null,
  };
}

const useShared = createSharedBalance<SolData>(fetchSOLBalance);

export function useSOLBalance(walletAddress: string | null) {
  const { value, isLoading, error, refetch } = useShared(walletAddress);
  const balance = value?.balance ?? null;
  const solPrice = value?.solPrice ?? null;
  const balanceUSD =
    balance !== null && solPrice !== null ? balance * solPrice : null;
  return { balance, balanceUSD, solPrice, isLoading, error, refetch };
}
