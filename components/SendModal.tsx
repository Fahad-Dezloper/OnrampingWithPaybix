"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import { PublicKey } from "@solana/web3.js";
import { Modal } from "./Modal";
import { Spinner } from "./Spinner";
import { NumberPad } from "./NumberPad";
import { useSendUSDC } from "@/hooks/useSendUSDC";
import { formatNumber, appendAmountKey } from "@/utils";

interface SendModalProps {
  isOpen: boolean;
  onClose: () => void;
  balance: number | null;
}

type Step = "amount" | "recipient" | "loading" | "success" | "error";

export function SendModal({ isOpen, onClose, balance }: SendModalProps) {
  const [step, setStep] = useState<Step>("amount");
  const [amount, setAmount] = useState("0");
  const [recipient, setRecipient] = useState("");
  const [txSig, setTxSig] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { sendUSDC } = useSendUSDC();

  const numAmount = parseFloat(amount) || 0;
  const exceedsBalance = balance !== null && numAmount > balance;
  const hasValidAmount = numAmount > 0 && !exceedsBalance;

  const isValidRecipient = useMemo(() => {
    if (!recipient) return false;
    try { new PublicKey(recipient); return true; } catch { return false; }
  }, [recipient]);

  const handleNumberPress = (num: string) => {
    setAmount((prev) => appendAmountKey(prev, num, 6));
  };
  const handleBackspace = () => {
    setAmount((prev) => (prev.length === 1 ? "0" : prev.slice(0, -1)));
  };

  const handleSend = async () => {
    if (!isValidRecipient) return;
    setStep("loading");
    setErrorMsg(null);
    try {
      const sig = await sendUSDC(recipient, numAmount);
      setTxSig(sig);
      setStep("success");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Transaction failed");
      setStep("error");
    }
  };

  const handleClose = () => {
    setStep("amount");
    setAmount("0");
    setRecipient("");
    setTxSig(null);
    setErrorMsg(null);
    onClose();
  };

  const formatAddr = (a: string) =>
    a.length > 10 ? `${a.slice(0, 4)}...${a.slice(-4)}` : a;

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <div className="flex items-center gap-2 mb-6">
        <Image src="/assets/send.svg" alt="Send" width={24} height={24} className="invert" />
        <h2 className="text-2xl font-semibold text-[#121212]">Send</h2>
      </div>

      <AnimatePresence mode="wait">
        {step === "amount" && (
          <motion.div key="amount" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {/* Big amount display */}
            <div className="text-center mb-2">
              <span className="text-5xl font-semibold text-[#121212]">${amount}</span>
              <span className="text-lg text-[#121212]/40 ml-2">USDC</span>
            </div>
            {/* Balance hint */}
            <p className="text-sm text-center mb-6 h-5">
              {exceedsBalance ? (
                <span className="text-red-500">Exceeds your balance</span>
              ) : balance !== null ? (
                <span className="text-[#121212]/50">{formatNumber(balance)} USDC available</span>
              ) : " "}
            </p>
            {/* MAX button */}
            {balance !== null && balance > 0 && (
              <div className="flex justify-end mb-2">
                <button
                  onClick={() => setAmount(String(balance))}
                  className="text-xs text-[#121212]/50 hover:text-[#121212] border border-[#121212]/15 rounded-full px-3 py-1 transition-colors"
                >
                  MAX
                </button>
              </div>
            )}
            <div className="mb-6 w-full flex justify-center">
              <NumberPad onNumberPress={handleNumberPress} onBackspace={handleBackspace} />
            </div>
            <motion.button
              onClick={() => setStep("recipient")}
              disabled={!hasValidAmount}
              whileTap={{ scale: 0.98 }}
              className="w-full h-10 bg-[#121212] rounded-full text-[#fafafa] font-semibold disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_4px_12px_rgba(18,18,18,0.15)]"
            >
              Continue
            </motion.button>
          </motion.div>
        )}

        {step === "recipient" && (
          <motion.div key="recipient" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button
              onClick={() => setStep("amount")}
              className="flex items-center gap-1.5 mb-4 text-sm text-[#121212]/50 hover:text-[#121212] transition-colors"
            >
              <Image src="/assets/chevron-down-icon.svg" alt="" width={10} height={10} className="rotate-90" />
              Edit amount
            </button>

            <label className="text-sm text-[#121212]/50 mb-1 block">Recipient wallet address</label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value.trim())}
              placeholder="Solana address..."
              className="w-full h-12 px-4 rounded-full border border-[#121212]/10 bg-transparent text-[#121212] outline-none focus:border-[#121212]/30 transition-colors mb-6 font-mono text-sm"
            />

            <div className="space-y-2 mb-8 text-sm">
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Amount</span>
                <span className="text-[#121212] font-medium">{formatNumber(numAmount)} USDC</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Network fee</span>
                <span className="text-[#121212]/60">~0.000005 SOL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#121212] font-semibold">They receive</span>
                <span className="text-[#121212] font-semibold">{formatNumber(numAmount)} USDC</span>
              </div>
            </div>

            <motion.button
              onClick={handleSend}
              disabled={!isValidRecipient}
              whileTap={{ scale: 0.98 }}
              className="w-full h-10 bg-[#121212] rounded-full text-[#fafafa] font-semibold disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_4px_12px_rgba(18,18,18,0.15)]"
            >
              Send
            </motion.button>
          </motion.div>
        )}

        {step === "loading" && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12"
          >
            <Spinner size={48} color="#121212" />
            <p className="mt-4 text-[#121212]/70">Sending {formatNumber(numAmount)} USDC…</p>
            <p className="mt-1 text-[#121212]/40 text-xs">Approve in your wallet</p>
          </motion.div>
        )}

        {step === "success" && (
          <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="space-y-2 mb-8 text-sm">
              <div className="flex justify-between">
                <span className="text-[#121212]/60">Sent to</span>
                <span className="text-[#121212] font-mono">{formatAddr(recipient)}</span>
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
            <p className="text-[#121212] font-medium mb-2">Send Failed</p>
            <p className="text-[#121212]/60 text-sm text-center mb-6">{errorMsg}</p>
            <motion.button
              onClick={() => setStep("recipient")}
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
