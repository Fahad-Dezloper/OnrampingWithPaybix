"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import { Modal } from "./Modal";
import { Spinner } from "./Spinner";

interface OnrampModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletAddress: string;
  userEmail?: string;
}

type Step = "loading" | "widget" | "fallback" | "error";

export function OnrampModal({ isOpen, onClose, walletAddress, userEmail }: OnrampModalProps) {
  const [step, setStep] = useState<Step>("loading");
  const [widgetUrl, setWidgetUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || !walletAddress) return;
    setStep("loading");

    (async () => {
      try {
        const res = await fetch("/api/onramp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ walletAddress, email: userEmail }),
        });
        const data = await res.json();

        if (!res.ok || data.error) {
          // No Paybis API key → show deposit address fallback
          setStep("fallback");
          return;
        }

        setWidgetUrl(data.widgetUrl);
        setStep("widget");
      } catch {
        setStep("fallback");
      }
    })();
  }, [isOpen, walletAddress, userEmail]);

  const handleClose = () => {
    setStep("loading");
    setWidgetUrl(null);
    setCopied(false);
    onClose();
  };

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const formatAddr = (a: string) =>
    a.length > 16 ? `${a.slice(0, 8)}...${a.slice(-8)}` : a;

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <h2 className="text-2xl font-semibold text-[#121212] mb-6">Add Funds</h2>

      <AnimatePresence mode="wait">
        {step === "loading" && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12"
          >
            <Spinner size={36} color="#121212" />
            <p className="mt-4 text-[#121212]/50 text-sm">Loading…</p>
          </motion.div>
        )}

        {step === "widget" && widgetUrl && (
          <motion.div key="widget" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="text-xs text-[#121212]/40 mb-3 text-center">
              Powered by{" "}
              <a href="https://paybis.com" target="_blank" rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-[#121212]"
              >
                Paybis
              </a>
            </p>
            <iframe
              src={widgetUrl}
              className="w-full rounded-2xl border border-[#121212]/10"
              style={{ height: 560 }}
              allow="camera; payment; clipboard-write"
              title="Paybis Onramp"
            />
          </motion.div>
        )}

        {step === "fallback" && (
          <motion.div key="fallback" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center"
          >
            {/* Tabs: Deposit address / Buy with Paybis link */}
            <div className="w-full mb-6">
              <p className="text-sm text-[#121212]/60 text-center mb-5">
                Send USDC or SOL directly to your wallet:
              </p>

              {/* QR Code */}
              <div className="flex justify-center mb-4">
                <div className="bg-white p-4 rounded-2xl">
                  <QRCodeSVG value={walletAddress} size={180} bgColor="#FFFFFF" fgColor="#121212" />
                </div>
              </div>

              {/* Address copy */}
              <button
                onClick={copyAddress}
                className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-[#121212]/5 transition-colors mb-4 ${copied ? "pointer-events-none" : "hover:bg-[#121212]/10"}`}
              >
                <span className="text-[#121212] text-sm font-mono truncate">
                  {formatAddr(walletAddress)}
                </span>
                <span className="text-[#121212]/50 text-xs shrink-0">
                  {copied ? "Copied!" : "Copy"}
                </span>
              </button>

              <p className="text-xs text-[#121212]/40 text-center mb-4">
                Solana network · USDC or SOL
              </p>

              {/* Paybis direct link */}
              <div className="h-px bg-[#121212]/10 mb-4" />
              <p className="text-sm text-[#121212]/60 text-center mb-3">
                Or buy crypto directly:
              </p>
              <a
                href={`https://paybis.com/buy-cryptocurrency/?crypto=USDC&network=SOL&walletAddress=${walletAddress}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-10 flex items-center justify-center rounded-full border border-[#121212]/20 text-[#121212] text-sm font-medium hover:bg-[#121212]/5 transition-colors"
              >
                Buy on Paybis ↗
              </a>
            </div>

            <p className="text-xs text-[#121212]/30 text-center">
              To embed Paybis in-app, set{" "}
              <code className="bg-[#121212]/5 px-1 rounded">PAYBIS_API_KEY</code>{" "}
              and{" "}
              <code className="bg-[#121212]/5 px-1 rounded">NEXT_PUBLIC_PAYBIS_PARTNER_ID</code>
            </p>
          </motion.div>
        )}

        {step === "error" && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex flex-col items-center py-8"
          >
            <p className="text-[#121212]/60 text-sm text-center mb-4">
              Could not load onramp. Please try again.
            </p>
            <motion.button
              onClick={() => setStep("loading")}
              whileTap={{ scale: 0.98 }}
              className="h-10 px-6 bg-[#121212] rounded-full text-[#fafafa] text-sm font-medium"
            >
              Retry
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
