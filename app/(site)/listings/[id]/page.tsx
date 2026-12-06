"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import VerifiedBadge from "@/components/VerifiedBadge";
import FoundingBadge from "@/components/FoundingBadge";
import LikeButton from "@/components/LikeButton";
import ShareButton from "@/components/ShareButton";
import SellerReviews from "@/components/SellersReviews";
import AddToCartButton from "@/components/AddToCartButton";
import StartChatButton from "@/components/StartChatButton";
import ReportButton from "@/components/ReportButton";
import ListingCard, { type CardListing } from "@/components/ListingCard";

type Listing = {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  price: number;
  original_price: number | null;
  category: string | null;
  image_url: string | null;
  condition: string | null;
  status: string;
  review_note: string | null;
  created_at: string;
  tags: string[] | null;
  stock: number | null;
  is_bundle: boolean | null;
  bundle_items: { name: string; price: number }[] | null;
  school: { name: string } | null;
};

type Seller = {
  full_name: string | null;
  is_verified: boolean | null;
  is_founding_seller: boolean | null;
};

const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

export default function ListingDetailPage() {
  const supabase = createClient();
  const { id } = useParams<{ id: string }>();

  const [listing, setListing] = useState<Listing | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [seller, setSeller] = useState<Seller | null>(null);
  const [similar, setSimilar] = useState<CardListing[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setActive(0);
    setSimilar([]);
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setMeId(user?.id ?? null);

      const { data: l, error: lErr } = await supabase
        .from("listings")
        .select("id, seller_id, title, description, price, original_price, category, image_url, condition, status, review_note, created_at, tags, stock, is_bundle, bundle_items, school:schools(name)")
        .eq("id", id)
        .maybeSingle();

      if (lErr) {
        setError(lErr.message);
        setLoading(false);
        return;
      }
      if (!l) {
        setLoading(false);
        return;
      }
      setListing(l as unknown as Listing);

      const [{ data: imgs }, { data: p }] = await Promise.all([
        supabase.from("listing_images").select("url, position").eq("listing_id", id).order("position"),
        supabase
          .from("profiles")
          .select("full_name, is_verified, is_founding_seller")
          .eq("id", l.seller_id)
          .maybeSingle(),
      ]);

      const urls = (imgs ?? []).map((i) => i.url);
      setImages(urls.length ? urls : l.image_url ? [l.image_url] : []);
      setSeller((p as Seller) ?? null);
      setLoading(false);

      const { data: sim } = await supabase.rpc("similar_listings", { p_listing_id: id, p_limit: 12 });
      setSimilar((sim ?? []) as unknown as CardListing[]);
    })();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <main className="dp-jj"><p className="dp-listing-muted">Loading...</p></main>;

  if (error)
    return (
      <main className="dp-jj">
        <p className="dp-listing-error">Could not load listing: {error}</p>
      </main>
    );

  if (!listing)
    return (
      <main className="dp-jj">
        <p className="dp-listing-muted">Listing not found.</p>
        <Link href="/" className="dp-listing-back">&larr; Back to browse</Link>
      </main>
    );

  const canReport = !!meId && meId !== listing.seller_id;
  const schoolName = listing.school?.name ?? null;
  const next = encodeURIComponent(`/listings/${listing.id}`);
  const posted = new Date(listing.created_at).toLocaleDateString("en-NG", {
    day: "numeric", month: "short", year: "numeric",
  });
  const catLabel = listing.category?.replace(/-/g, " ") ?? null;
  const isOwner = meId === listing.seller_id;

  const go = (d: number) =>
    setActive((a) => (images.length ? (a + d + images.length) % images.length : 0));

  return (
    <main className="dp-jj">
      <nav className="dp-jj-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        {catLabel && <><span>/</span><Link href={`/browse?category=${listing.category}`}>{catLabel}</Link></>}
        <span>/</span>
        <span className="dp-jj-crumb-now">{listing.title}</span>
      </nav>

      <div className="dp-jj-grid">
        <div className="dp-jj-left">
          {/* gallery */}
          <section className="dp-jj-card dp-jj-gallery">
            <div className="dp-jj-hero">
              {images.length ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={images[active]} alt={listing.title} />
              ) : (
                <div className="dp-jj-nophoto">No photo</div>
              )}
              {images.length > 1 && (
                <>
                  <button type="button" className="dp-jj-arrow l" aria-label="Previous photo" onClick={() => go(-1)}>&lsaquo;</button>
                  <button type="button" className="dp-jj-arrow r" aria-label="Next photo" onClick={() => go(1)}>&rsaquo;</button>
                  <span className="dp-jj-count">{active + 1}/{images.length}</span>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="dp-jj-thumbs">
                {images.map((u, i) => (
                  <button key={u} type="button" className={i === active ? "is-active" : ""} onClick={() => setActive(i)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* title + details */}
          <section className="dp-jj-card">
            {listing.is_bundle && (
              <span style={{ display: "inline-block", marginBottom: 6, padding: "3px 10px", borderRadius: 999, background: "#0b3b33", color: "#fff", fontSize: 12, fontWeight: 700 }}>
                &#127891; Graduation bundle
              </span>
            )}
            <h1 className="dp-jj-title">{listing.title}</h1>
            <p className="dp-jj-sub">
              {schoolName && <>&#128205; {schoolName} &middot; </>}Posted {posted}
            </p>
            <div style={{ margin: "10px 0" }}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <LikeButton listingId={listing.id} />
                {listing.status === "active" && <ShareButton listingId={listing.id} title={listing.title} price={listing.price} />}
              </div>
            </div>

            <dl className="dp-jj-facts">
              {listing.condition && (<><dt>Condition</dt><dd>{CONDITION_LABELS[listing.condition] ?? listing.condition}</dd></>)}
              {catLabel && (<><dt>Category</dt><dd style={{ textTransform: "capitalize" }}>{catLabel}</dd></>)}
              {schoolName && (<><dt>Campus</dt><dd>{schoolName}</dd></>)}
              {listing.stock != null && listing.status === "active" && (<><dt>In stock</dt><dd>{listing.stock}</dd></>)}
            </dl>

            {listing.is_bundle && !!listing.bundle_items?.length && (
              <>
                <h2 className="dp-jj-h">Included in this bundle</h2>
                <ul className="dp-jj-tips">
                  {(listing.bundle_items ?? []).map((b, i) => (
                    <li key={i}>
                      {b.name} <span className="dp-listing-muted">(&#8358;{Number(b.price).toLocaleString()} on its own)</span>
                    </li>
                  ))}
                </ul>
                {listing.original_price && listing.original_price > listing.price && (
                  <p className="dp-listing-muted">
                    Bought separately: &#8358;{listing.original_price.toLocaleString()}. Bundle price: &#8358;{listing.price.toLocaleString()}. You save &#8358;{(listing.original_price - listing.price).toLocaleString()}.
                  </p>
                )}
              </>
            )}

            {listing.description && (
              <>
                <h2 className="dp-jj-h">Description</h2>
                <p className="dp-listing-desc">{listing.description}</p>
              </>
            )}

            {!!listing.tags?.length && (
              <div className="dp-listing-tags" style={{ marginTop: 12 }}>
                {listing.tags.map((t) => <span key={t}>#{t}</span>)}
              </div>
            )}
          </section>

          <SellerReviews sellerId={listing.seller_id} listingId={listing.id} />
        </div>

        {/* right column */}
        <aside className="dp-jj-right">
          <section className="dp-jj-card">
            <p className="dp-jj-price">
              &#8358;{listing.price.toLocaleString()}
              {listing.original_price && listing.original_price > listing.price ? (
                <span className="dp-listing-was">&#8358;{listing.original_price.toLocaleString()}</span>
              ) : null}
            </p>

            {listing.status !== "active" && (
              <p className="dp-listing-muted">
                {listing.status === "pending" && "Pending approval. Only you can see this listing."}
                {listing.status === "rejected" &&
                  `This listing was rejected${listing.review_note ? `: ${listing.review_note}` : "."}`}
                {listing.status === "sold" && "This item has been sold."}
              </p>
            )}

            {listing.status === "active" && (
              <div className="dp-jj-protect">
                <strong>&#128274; Buyer protection</strong>
                <span>
                  Pay through Despr8 and your money is held until you confirm you have the item.
                </span>
              </div>
            )}

            {listing.status === "active" && !isOwner && (
              meId ? (
                <div className="dp-jj-actions">
                  <StartChatButton
                    listingId={listing.id}
                    sellerId={listing.seller_id}
                    className="dp-listing-cta"
                  />
                  <AddToCartButton listingId={listing.id} />
                </div>
              ) : (
                <div className="dp-panel" style={{ marginTop: 12 }}>
                  <p style={{ margin: "0 0 10px", fontSize: 14 }}>
                    {schoolName
                      ? `Only ${schoolName} students can buy this item. Create an account and choose ${schoolName} to message the seller.`
                      : "Create an account to message the seller or add this item to your cart."}
                  </p>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <Link href={`/signup?next=${next}`} className="dp-btn">Create account</Link>
                    <Link href={`/login?next=${next}`} className="dp-btn-o">Sign in</Link>
                  </div>
                </div>
              )
            )}
          </section>

          <section className="dp-jj-card">
            <p className="dp-listing-muted" style={{ marginBottom: 6 }}>Seller</p>
            <Link
              href={`/sellers/${listing.seller_id}`}
              className="dp-link dp-jj-seller"
            >
              {seller?.full_name ?? "Student seller"}
              {seller?.is_verified && <VerifiedBadge size={16} />}
              {seller?.is_founding_seller && <FoundingBadge />}
            </Link>
            {schoolName && <p className="dp-listing-muted" style={{ fontSize: 13 }}>Located at {schoolName}</p>}
            <p style={{ marginTop: 8 }}>
              <Link href={`/sellers/${listing.seller_id}`} className="dp-link" style={{ fontSize: 13 }}>
                View profile &rarr;
              </Link>
            </p>
          </section>

          <section className="dp-jj-card">
            <h2 className="dp-jj-h" style={{ marginTop: 0 }}>Safety tips</h2>
            <ul className="dp-jj-tips">
              <li>Meet in a busy public place on campus.</li>
              <li>Inspect the item before you pay.</li>
              <li>Pay only through Despr8 checkout. Never send money to a seller&apos;s account.</li>
              <li>Only confirm receipt when the item is in your hands.</li>
            </ul>
            {canReport && (
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12 }}>
                <ReportButton type="listing" targetId={listing.id} />
                <ReportButton type="user" targetId={listing.seller_id} />
              </div>
            )}
          </section>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="dp-jj-similar">
          <h2 className="dp-h2" style={{ margin: "0 0 12px" }}>Similar products</h2>
          <div className="dp-lgrid">
            {similar.map((s) => <ListingCard key={s.id} listing={s} />)}
          </div>
        </section>
      )}
    </main>
  );
}
