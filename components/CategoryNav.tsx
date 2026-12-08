import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

export default function CategoryNav({ finalYear = false }: { finalYear?: boolean }) {
  return (
    <nav className="dp-nav" aria-label="Categories">
      <Link href="/browse">All</Link>
      {finalYear && (
        <Link href="/browse?final=1" className="dp-nav-final">Final year sale</Link>
      )}
      {CATEGORIES.map((c) => (
        <Link key={c.slug} href={`/browse?cat=${c.slug}`}>{c.label}</Link>
      ))}
    </nav>
  );
}
