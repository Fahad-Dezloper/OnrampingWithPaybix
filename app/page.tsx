"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { usePrivy } from "@privy-io/react-auth";
import { useWallets } from "@privy-io/react-auth/solana";
import { useUSDCBalance } from "@/hooks/useUSDCBalance";
import { useSOLBalance } from "@/hooks/useSOLBalance";
import { SendModal } from "@/components/SendModal";
import { WithdrawModal } from "@/components/WithdrawModal";
import { OnrampModal } from "@/components/OnrampModal";
import { Spinner } from "@/components/Spinner";
import { formatNumber } from "@/utils";
import Image from "next/image";

type ModalType = "send" | "withdraw" | "onramp" | null;

export default function Home() {
  const { ready, login, authenticated, logout, user } = usePrivy();
  const { wallets } = useWallets();

  // Prefer the Privy embedded wallet; fall back to the first connected wallet
  const embeddedWallet = wallets.find((w) => (w as { walletClientType?: string }).walletClientType === "privy");
  const wallet = embeddedWallet ?? wallets[0] ?? null;
  const walletAddress = wallet?.address ?? null;

  const { balance: usdcBalance, refetch: refetchUSDC } = useUSDCBalance(walletAddress);
  const { balance: solBalance, balanceUSD: solBalanceUSD, refetch: refetchSOL } = useSOLBalance(walletAddress);

  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [copied, setCopied] = useState(false);

  // Derive user email for Paybis pre-fill
  const userEmail = user?.email?.address ?? undefined;

  const totalUSD = (usdcBalance ?? 0) + (solBalanceUSD ?? 0);
  const [whole, cents] = totalUSD.toFixed(2).split(".");

  const closeModal = () => {
    refetchUSDC();
    refetchSOL();
    setActiveModal(null);
  };

  const copyAddress = async () => {
    if (!walletAddress) return;
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const formatAddr = (a: string) =>
    a.length > 10 ? `${a.slice(0, 4)}...${a.slice(-4)}` : a;

  const TRANSITION = { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <main className="w-full flex flex-col items-center px-4 py-6">
      {/* Hero */}
      <h1 className="text-3xl font-semibold text-[#121212] text-center leading-tight mb-8">
        Send. Withdraw. Buy.
        <br />
        <span className="text-[#121212]/40">Simply.</span>
      </h1>

      {!ready && (
        <div className="flex justify-center py-8">
          <Spinner size={32} color="#121212" />
        </div>
      )}

      {ready && (
        <AnimatePresence mode="popLayout" initial={false}>
          {!authenticated ? (
            <motion.div
              key="unauthenticated"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION}
              className="w-full max-w-[320px] flex flex-col items-center"
            >
              <p className="text-sm text-[#121212]/50 mb-8 text-center leading-relaxed">
                Login with email, Google, X, or your wallet.
                <br />
                A Solana wallet is created automatically.
              </p>
              <motion.button
                onClick={login}
                whileTap={{ scale: 0.98 }}
                className="w-full h-11 bg-[#121212] rounded-full text-[#fafafa] font-semibold shadow-[0_4px_12px_rgba(18,18,18,0.15)]"
              >
                Get started
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="authenticated"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION}
              className="w-full max-w-[320px] flex flex-col items-center"
            >
              {/* Balance card */}
              <div className="w-full bg-white rounded-3xl border border-[#121212]/8 shadow-sm p-6 mb-6">
                <p className="text-xs text-[#121212]/40 font-medium uppercase tracking-wider mb-1">
                  Total balance
                </p>
                <p className="text-4xl font-semibold text-[#121212] mb-4">
                  ${whole}
                  <span className="text-[#121212]/40">.{cents}</span>
                </p>

                {/* Assets */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Image src="/assets/usdc-icon.svg" alt="USDC" width={20} height={20} />
                      <span className="text-sm text-[#121212]">USDC</span>
                    </div>
                    <span className="text-sm text-[#121212] font-medium">
                      {usdcBalance !== null ? formatNumber(usdcBalance) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Image src="/assets/sol-icon.svg" alt="SOL" width={20} height={20} />
                      <span className="text-sm text-[#121212]">SOL</span>
                    </div>
                    <span className="text-sm text-[#121212] font-medium">
                      {solBalance !== null ? solBalance.toFixed(4) : "—"}
                    </span>
                  </div>
                </div>

                {/* Wallet address */}
                {walletAddress && (
                  <button
                    onClick={copyAddress}
                    className="mt-4 w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#121212]/4 hover:bg-[#121212]/8 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Image src="/assets/sol-icon.svg" alt="" width={14} height={14} />
                      <span className="text-xs text-[#121212]/60 font-mono">
                        {formatAddr(walletAddress)}
                      </span>
                    </div>
                    <Image
                      src={copied ? "/assets/success-alt.svg" : "/assets/copy-icon.svg"}
                      alt=""
                      width={copied ? 14 : 12}
                      height={copied ? 8 : 12}
                    />
                  </button>
                )}
              </div>

              {/* Action buttons */}
              <div className="w-full grid grid-cols-3 gap-3 mb-6">
                <ActionBtn
                  icon="/assets/send.svg"
                  label="Send"
                  onClick={() => setActiveModal("send")}
                />
                <ActionBtn
                  icon="/assets/receive.svg"
                  label="Withdraw"
                  onClick={() => setActiveModal("withdraw")}
                />
                <ActionBtn
                  icon="/assets/receive-alt.svg"
                  label="Buy"
                  onClick={() => setActiveModal("onramp")}
                />
              </div>

              {/* Low SOL warning */}
              {solBalance !== null && solBalance < 0.001 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 mb-4"
                >
                  <p className="text-xs text-amber-700">
                    You need a tiny bit of SOL for network fees (~0.000005 SOL per tx).
                    Use <strong>Buy</strong> to add funds.
                  </p>
                </motion.div>
              )}

              {/* Logout */}
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-sm text-[#121212]/40 hover:text-[#121212]/70 transition-colors mt-2"
              >
                <Image src="/assets/logout-icon.svg" alt="" width={14} height={14} />
                Log out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Modals */}
      {walletAddress && (
        <>
          <SendModal
            isOpen={activeModal === "send"}
            onClose={closeModal}
            balance={usdcBalance}
          />
          <WithdrawModal
            isOpen={activeModal === "withdraw"}
            onClose={closeModal}
            balance={usdcBalance}
          />
          <OnrampModal
            isOpen={activeModal === "onramp"}
            onClose={closeModal}
            walletAddress={walletAddress}
            userEmail={userEmail}
          />
        </>
      )}
    </main>
  );
}

function ActionBtn({
  icon,
  label,
  onClick,
}: {
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className="flex flex-col items-center gap-2 py-4 rounded-2xl border border-[#121212]/10 hover:bg-[#121212]/4 transition-colors"
    >
      <div className="w-10 h-10 rounded-full bg-[#121212] flex items-center justify-center">
        <Image src={icon} alt={label} width={18} height={18} className="invert" />
      </div>
      <span className="text-xs font-medium text-[#121212]/70">{label}</span>
    </motion.button>
  );
}
