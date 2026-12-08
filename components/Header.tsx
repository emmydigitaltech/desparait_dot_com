import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import CategoryNav from "./CategoryNav";
import ProfileMenu from "./ProfileMenu";
import ThemeToggle from "./Themetoggle";
import CartIcon from "./CartIcon";
import MessageIcon from "./MessageIcon";
import FinalYearPopup from "./FinalYearPopup";
import NotificationBell from "@/components/NotificationBell";

export default async function Header() {
  await connection(); // must come before any Supabase call

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  let isSeller = false;
  let finalYear = false;
  let avatarUrl: string | null = null;
  let fullName: string | null = null;
  let cartCount = 0;
  let unreadCount = 0;
  if (user) {
    const [{ data: profile }, { count: cart }, { count: unread }, { data: adminRole }, { data: level }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("avatar_url, full_name, is_verified, role")
          .eq("id", user.id)
          .single(),
        supabase.from("cart_items").select("id", { count: "exact", head: true }),
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .is("read_at", null)
          .neq("sender_id", user.id),
        supabase.rpc("current_admin_role"),
        supabase.rpc("my_academic_level"),
      ]);
    isAdmin = !!adminRole;
    isSeller = !!profile?.is_verified || profile?.role === "admin";
    finalYear = !!(level as { final_year?: boolean } | null)?.final_year;
    avatarUrl = profile?.avatar_url ?? null;
    fullName = profile?.full_name ?? null;
    cartCount = cart ?? 0;
    unreadCount = unread ?? 0;
  }

  // buyer/seller is a view preference kept in a cookie; real permissions are enforced on the server
  const savedMode = (await cookies()).get("dp_mode")?.value;
  const mode: "buyer" | "seller" = isSeller && savedMode !== "buyer" ? "seller" : "buyer";
  const showSell = !isSeller || mode === "seller";

  return (
    <header className="dp-header">
      <div className="dp-top">
        <Link href="/" className="dp-logo" aria-label="Despariat home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Despariat" className="dp-logo-img" />
        </Link>

        <form action="/browse" className="dp-search" role="search">
          <input
            name="q"
            placeholder={"Search phones, textbooks, braiding, printing\u2026"}
            aria-label="Search listings"
          />
          <button type="submit">Search</button>
        </form>

        <div className="dp-actions">
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/dashboard" className="dp-btn-o dp-hide-sm">Dashboard</Link>
              <Link href="/messages" className="dp-btn-o dp-cart-link" aria-label="Messages">
                <MessageIcon size={20} />
                {unreadCount > 0 && <span className="dp-cart-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </Link>
              <Link href="/cart" className="dp-btn-o dp-cart-link" aria-label="Cart">
                <CartIcon size={20} />
                {cartCount > 0 && <span className="dp-cart-badge">{cartCount > 99 ? "99+" : cartCount}</span>}
              </Link>
              {showSell && <Link href="/listings/new" className="dp-btn dp-hide-sm">Sell something</Link>}
              <ProfileMenu
                isAdmin={isAdmin}
                avatarUrl={avatarUrl}
                name={fullName}
                bell={<NotificationBell />}
                isSeller={isSeller}
                mode={mode}
                finalYear={finalYear}
              />
            </>
          ) : (
            <>
              <Link href="/login" className="dp-btn-o">Sign in</Link>
              <Link href="/signup" className="dp-btn dp-hide-sm">Create account</Link>
            </>
          )}
        </div>
      </div>
      <CategoryNav finalYear={finalYear} />
      {finalYear && <FinalYearPopup canSell={isSeller} />}
    </header>
  );
}
