import Link from "next/link";
import VerifiedBadge from "@/components/VerifiedBadge";
import FoundingBadge from "@/components/FoundingBadge";
import QuickAddButton from "@/components/QuickAddButton";

export type CardListing = {
  id: string;
  title: string;
  price: number;
  original_price: number | null;
  image_url: string | null;
  condition?: string | null;
  category: string | null;
  boosted_until?: string | null;
  is_bundle?: boolean | null;
  rating_avg?: number | null;
  rating_count?: number | null;
  seller?: {
    full_name: string | null;
    is_verified: boolean | null;
    is_founding_seller?: boolean | null;
  } | null;
  school?: { name: string } | null;
};

const CONDITION_LABEL: Record<string, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
};

function Stars({ rating }: { rating: number }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span className="dp-stars" role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      <span className="dp-stars-fill" style={{ width: `${pct}%` }}>★★★★★</span>
      ★★★★★
    </span>
  );
}

export default function ListingCard({ listing, priority = false }: { listing: CardListing; priority?: boolean }) {
  const {
    id, title, price, original_price, image_url, condition,
    seller, school, boosted_until, rating_avg, rating_count, is_bundle,
  } = listing;
  const off =
    original_price && original_price > price
      ? Math.round((1 - price / original_price) * 100)
      : 0;
  const promoted = !!boosted_until && new Date(boosted_until).getTime() > Date.now();
  const verified = !!seller?.is_verified;
  const founding = !!seller?.is_founding_seller;

  return (
    <div className="dp-lc-wrap">
      <Link href={`/listings/${id}`} className="dp-lc">
        <div className="dp-lc-img">
          {image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image_url} alt={title} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" />
          ) : (
            <span className="dp-lc-noimg">No photo</span>
          )}
          {off > 0 && <span className="dp-lc-off">-{off}%</span>}
          {promoted && <span className="dp-lc-promo">Sponsored</span>}
        </div>
        <div className="dp-lc-body">
          <p className="dp-lc-price">
            <span className="dp-lc-amt">
              <span className="dp-lc-cur">₦</span>
              {price.toLocaleString()}
            </span>
            {off > 0 && <s className="dp-lc-old">₦{original_price!.toLocaleString()}</s>}
          </p>
          <p className="dp-lc-title">{title}</p>
          {is_bundle && <p className="dp-lc-meta" style={{ fontWeight: 700 }}>&#127891; Graduation bundle</p>}
          <p className="dp-lc-rate">
            <Stars rating={Number(rating_avg ?? 0)} />
            {Number(rating_count ?? 0) > 0 ? (
              <>
                <span>{Number(rating_avg).toFixed(1)}</span>
                <span className="dp-lc-rcount">({Number(rating_count).toLocaleString()})</span>
              </>
            ) : (
              <span className="dp-lc-rcount">No reviews</span>
            )}
          </p>
          <p
            className="dp-lc-meta"
            style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}
          >
            {condition ? CONDITION_LABEL[condition] ?? condition : ""}
            {verified && (
              <>
                {condition ? <span>·</span> : null}
                <VerifiedBadge size={14} />
                <span>Verified</span>
              </>
            )}
            {founding && (
              <>
                {condition || verified ? <span>·</span> : null}
                <FoundingBadge compact />
              </>
            )}
          </p>
          {school?.name && <p className="dp-lc-school">📍 {school.name}</p>}
        </div>
      </Link>
      <QuickAddButton listingId={id} />
    </div>
  );
}