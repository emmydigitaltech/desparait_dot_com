"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SignOutButton from "@/app/(site)/components/SignOutButton";
import Avatar from "@/components/Avatar";

export default function ProfileMenu({
  isAdmin = false,
  avatarUrl = null,
  name = null,
  bell = null,
  isSeller = false,
  mode = "buyer",
  finalYear = false,
}: {
  isAdmin?: boolean;
  avatarUrl?: string | null;
  name?: string | null;
  bell?: ReactNode;
  isSeller?: boolean;
  mode?: "buyer" | "seller";
  finalYear?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [acct, setAcct] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function switchMode(m: "buyer" | "seller") {
    if (m === mode) return setOpen(false);
    // a view preference only: the server still checks real permissions
    document.cookie = `dp_mode=${m}; path=/; max-age=31536000; samesite=lax`;
    setOpen(false);
    router.push(m === "seller" ? "/dashboard" : "/");
    router.refresh();
  }

  const sellerView = isSeller && mode === "seller";

  return (
    <div className="dp-menu" ref={ref}>
      <button
        type="button"
        className="dp-avatar-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar url={avatarUrl} name={name} size={32} />
        <span aria-hidden="true">&#9662;</span>
      </button>

      {bell}

      {open && (
        <div
          className="dp-menu-list dp-mm"
          role="menu"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          {name && <div className="dp-mm-name">{name}</div>}

          <div className="dp-mode" role="group" aria-label="Switch between buying and selling">
            <button
              type="button"
              className={mode === "buyer" || !isSeller ? "is-on" : ""}
              aria-pressed={mode === "buyer" || !isSeller}
              onClick={() => switchMode("buyer")}
            >
              Buyer
            </button>
            {isSeller ? (
              <button
                type="button"
                className={mode === "seller" ? "is-on" : ""}
                aria-pressed={mode === "seller"}
                onClick={() => switchMode("seller")}
              >
                Seller
              </button>
            ) : (
              <Link href="/verify" role="menuitem">Become a seller</Link>
            )}
          </div>

          <div className="dp-mm-sec">
            <Link href="/dashboard" className="dp-menu-item" role="menuitem">Dashboard</Link>
            <Link href={sellerView ? "/orders?tab=selling" : "/orders?tab=buying"} className="dp-menu-item" role="menuitem">
              {sellerView ? "Orders" : "My orders"}
            </Link>
            {sellerView && (
              <Link href="/listings" className="dp-menu-item" role="menuitem">My listings</Link>
            )}
            {sellerView && finalYear && (
              <Link href="/listings/new?final=1" className="dp-menu-item" role="menuitem">Final year sale</Link>
            )}
            <Link href="/giveaway" className="dp-menu-item" role="menuitem">Campus giveaway</Link>
          </div>

          <div className="dp-mm-sec">
            <button
              type="button"
              className="dp-menu-item dp-mm-toggle"
              aria-expanded={acct}
              onClick={() => setAcct((v) => !v)}
            >
              <span>Account</span>
              <span aria-hidden="true" className={acct ? "dp-mm-chev is-open" : "dp-mm-chev"}>&#9662;</span>
            </button>
            {acct && (
              <div className="dp-mm-sub">
                <Link href="/dashboard/profile" className="dp-menu-item" role="menuitem">Edit profile</Link>
                {isSeller && (
                  <Link href="/settings/bank" className="dp-menu-item" role="menuitem">Payout account</Link>
                )}
                <Link href="/saved-searches" className="dp-menu-item" role="menuitem">Saved searches</Link>
                <Link href="/settings" className="dp-menu-item" role="menuitem">Settings</Link>
                {!isSeller && <Link href="/verify" className="dp-menu-item" role="menuitem">Get verified</Link>}
              </div>
            )}
          </div>

          <div className="dp-mm-sec">
            {isAdmin && <Link href="/admin" className="dp-menu-item" role="menuitem">Admin</Link>}
            <SignOutButton className="dp-menu-item dp-logout" />
          </div>
        </div>
      )}
    </div>
  );
}
