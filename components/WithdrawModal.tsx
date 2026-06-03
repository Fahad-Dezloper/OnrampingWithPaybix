"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import { PublicKey } from "@solana/web3.js";
import { Modal } from "./Modal";
import { Spinner } from "./Spinner";
import { useSendUSDC } from "@/hooks/useSendUSDC";
import { formatNumber } from "@/utils";

interface WithdrawModalProps {
  isOpen: boolean;
  onClose: () => void;
  balance: number | null;
}

type Step = "input" | "loading" | "success" | "error";

const MIN_WITHDRAW = 0.01;

export function WithdrawModal({ isOpen, onClose, balance }: WithdrawModalProps) {
  const [step, setStep] = useState<Step>("input");
  const [destination, setDestination] = useState("");
  const [amount, setAmount] = useState("");
  const [txSig, setTxSig] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { sendUSDC } = useSendUSDC();

  const numAmount = parseFloat(amount) || 0;
  const usdcBalance = balance ?? 0;
  const belowMin = numAmount > 0 && numAmount < MIN_WITHDRAW;
  const exceedsBalance = numAmount > usdcBalance;
  const isValidAmount = numAmount >= MIN_WITHDRAW && !exceedsBalance;

  const isValidDestination = useMemo(() => {
    if (!destination) return false;
    try { new PublicKey(destination); return true; } catch { return false; }
  }, [destination]);

  const canProceed = isValidDestination && isValidAmount;

  const handleWithdraw = async () => {
    if (!canProceed) return;
    setStep("loading");
    setErrorMsg(null);
    try {
      const sig = await sendUSDC(destination, numAmount);
      setTxSig(sig);
      setStep("success");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Withdrawal failed");
      setStep("error");
    }
  };

  const handleClose = () => {
    setStep("input");
    setDestination("");
    setAmount("");
    setTxSig(null);
    setErrorMsg(null);
    onClose();
  };

  const formatAddr = (a: string) =>
    a.length > 10 ? `${a.slice(0, 4)}...${a.slice(-4)}` : a;

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <div className="flex items-center gap-2 mb-6">
        <Image src="/assets/receive.svg" alt="Withdraw" width={24} height={24} className="invert" />
        <h2 className="text-2xl font-semibold text-[#121212]">Withdraw</h2>
      </div>

      <AnimatePresence mode="wait">
        {step === "input" && (
          <motion.div key="input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Destination */}
            <div className="mb-4">
              <label className="text-sm text-[#121212]/50 mb-1 block">
                Destination wallet address
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value.trim())}
                placeholder="Solana address..."
                className="w-full h-12 px-4 rounded-full border border-[#121212]/10 bg-transparent text-[#121212] outline-none focus:border-[#121212]/30 transition-colors font-mono text-sm"
              />
            </div>

            {/* Amount */}
            <div className="mb-6">
              <label className="text-sm text-[#121212]/50 mb-1 block">
                Amount (USDC)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="flex-1 h-12 px-4 rounded-full border border-[#121212]/10 bg-transparent text-[#121212] outline-none focus:border-[#121212]/30 transition-colors"
                />
                <button
                  onClick={() => setAmount(String(usdcBalance))}
                  className="h-12 px-4 rounded-full border border-[#121212]/10 text-[#121212]/70 text-sm font-medium hover:bg-[#121212]/5 transition-colors shrink-0"
                >
                  Max
                </button>
              </div>
              <p className="text-xs mt-1 ml-4">
                {belowMin ? (
                  <span className="text-red-500">Minimum withdrawal is $0.01</span>
                ) : exceedsBalance ? (
                  <span className="text-red-500">Exceeds your balance</span>
                ) : (
                  <span className="text-[#121212]/40">
                    Available: {formatNumber(usdcBalance)} USDC
                  </span>
                )}
              </p>
            </div>

            {/* Summary */}
            <div className="space-y-2 mb-8 text-sm">
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Amount</span>
                <span className="text-[#121212]">{formatNumber(numAmount)} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Network fee</span>
                <span className="text-[#121212]/60">~0.000005 SOL</span>
              </div>
            </div>

            <motion.button
              onClick={handleWithdraw}
              disabled={!canProceed}
              whileTap={{ scale: 0.98 }}
              className="w-full h-10 bg-[#121212] rounded-full text-[#fafafa] font-semibold disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_4px_12px_rgba(18,18,18,0.15)]"
            >
              Withdraw
            </motion.button>
          </motion.div>
        )}

        {step === "loading" && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12"
          >
            <Spinner size={48} color="#121212" />
            <p className="mt-4 text-[#121212]/70">Processing withdrawal…</p>
            <p className="mt-1 text-[#121212]/40 text-xs">Approve in your wallet</p>
          </motion.div>
        )}

        {step === "success" && (
          <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="space-y-2 mb-8 text-sm">
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Sent to</span>
                <span className="text-[#121212] font-mono">{formatAddr(destination)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Amount</span>
                <span className="text-[#121212] font-medium">{formatNumber(numAmount)} USDC</span>
              </div>
              {txSig && (
                <div className="flex justify-between">
                  <span className="text-[#121212]/60">Tx</span>
                  <a
                    href={`https://solscan.io/tx/${txSig}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#121212]/60 hover:text-[#121212] underline underline-offset-2 font-mono text-xs"
                  >
                    {txSig.slice(0, 8)}…
                  </a>
                </div>
              )}
            </div>
            <motion.button
              onClick={handleClose}
              whileTap={{ scale: 0.98 }}
              className="w-full h-10 bg-[#fafafa] border border-[#121212]/70 rounded-full flex items-center justify-center shadow-[0_4px_12px_rgba(18,18,18,0.15)]"
            >
              <Image src="/assets/success-alt.svg" alt="Done" width={24} height={24} />
            </motion.button>
          </motion.div>
        )}

        {step === "error" && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-8"
          >
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
              <span className="text-red-500 text-2xl">!</span>
            </div>
            <p className="text-[#121212] font-medium mb-2">Withdrawal Failed</p>
            <p className="text-[#121212]/60 text-sm text-center mb-6">{errorMsg}</p>
            <motion.button
              onClick={() => setStep("input")}
              whileTap={{ scale: 0.98 }}
              className="w-full h-10 bg-[#121212] rounded-full text-[#fafafa] font-semibold shadow-[0_4px_12px_rgba(18,18,18,0.15)]"
            >
              Try Again
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
