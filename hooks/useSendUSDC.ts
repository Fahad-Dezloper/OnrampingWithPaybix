"use client";

import { useCallback } from "react";
import { useWallets } from "@privy-io/react-auth/solana";
import {
  Connection,
  PublicKey,
  VersionedTransaction,
  TransactionMessage,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  getAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";

const USDC_MINT = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");

export function useSendUSDC() {
  const { wallets } = useWallets();

  const sendUSDC = useCallback(
    async (toAddress: string, amount: number): Promise<string> => {
      const wallet = wallets[0];
      if (!wallet) throw new Error("No wallet connected");

      const rpcUrl =
        process.env.NEXT_PUBLIC_RPC_URL || "https://api.mainnet-beta.solana.com";
      const connection = new Connection(rpcUrl, "confirmed");

      const fromPubkey = new PublicKey(wallet.address);
      const toPubkey = new PublicKey(toAddress);

      const fromATA = await getAssociatedTokenAddress(
        USDC_MINT,
        fromPubkey,
        false,
        TOKEN_PROGRAM_ID
      );
      const toATA = await getAssociatedTokenAddress(
        USDC_MINT,
        toPubkey,
        false,
        TOKEN_PROGRAM_ID
      );

      // Verify recipient has a USDC token account
      try {
        await getAccount(connection, toATA);
      } catch {
        throw new Error(
          "Recipient has no USDC account. They need to hold USDC first."
        );
      }

      const amountBase = BigInt(Math.floor(amount * 1_000_000));

      const transferIx = createTransferInstruction(
        fromATA,
        toATA,
        fromPubkey,
        amountBase,
        [],
        TOKEN_PROGRAM_ID
      );

      const { blockhash } = await connection.getLatestBlockhash("confirmed");
      const message = new TransactionMessage({
        payerKey: fromPubkey,
        recentBlockhash: blockhash,
        instructions: [transferIx],
      }).compileToV0Message();

      const tx = new VersionedTransaction(message);
      const txBytes = tx.serialize();

      let signedTransaction: Uint8Array;
      try {
        const result = await wallet.signTransaction({ transaction: txBytes });
        signedTransaction = result.signedTransaction;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Signing rejected";
        throw new Error(msg);
      }

      const txSig = await connection.sendRawTransaction(signedTransaction, {
        skipPreflight: false,
      });

      await connection.confirmTransaction(txSig, "confirmed");
      return txSig;
    },
    [wallets]
  );

  return { sendUSDC };
}
