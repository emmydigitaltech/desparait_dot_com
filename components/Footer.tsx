import Link from "next/link";
import CurrentYear from "./CurrentYear";
import { SUPPORT_EMAIL as SUPPORT } from "@/lib/site";



export default function Footer() {
  return (
    <footer className="dp-footer">
      <div className="dp-fc">
        <div>
          <h4 aria-level={2}>Despr8</h4>
          <span style={{ opacity: 0.75 }}>The student marketplace.</span>
        </div>
        <div>
          <h4 aria-level={2}>Get started</h4>
          <Link href="/signup">Create account</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/verify">Become a seller</Link>
        </div>
        <div>
          <h4 aria-level={2}>Help</h4>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/safety">Safety tips</Link>
          {SUPPORT && <a href={`mailto:${SUPPORT}`}>Contact us</a>}
        </div>
        <div>
          <h4 aria-level={2}>Legal</h4>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
      </div>

      <div className="dp-copy">
        &copy; <CurrentYear /> Despr8. Meet in public places and inspect items before paying.
      </div>
    </footer>
  );
}