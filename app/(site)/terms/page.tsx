import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/terms" }, title: "Terms of Service – Despr8" };

// Change this in one place once the company registration is approved.
const OPERATOR = "DESPR8";

export default function Terms() {
  return (
    <article className="dp-legal">
      <h1>Terms of Service</h1>
      <p className="dp-meta">Effective date: 9 December 2026</p>

      <p>
        These terms govern your use of Despr8 (the &ldquo;Service&rdquo;), a campus marketplace where students list,
        find, buy and sell items and services. The Service is operated by {OPERATOR}, Nigeria (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;). By signing in or using the Service you agree to these terms. If you do not agree, do not use it.
      </p>

      <h2>1. What Despr8 is</h2>
      <p>
        Despr8 connects buyers and sellers and offers a protected payment option called Buyer Protection. We are not
        the seller of any item, we do not own or inspect listed items, and we are not a bank. The sale contract is
        between the buyer and the seller. We provide the platform and the payment holding step described in section 3.
      </p>

      <h2>2. Your account</h2>
      <ul>
        <li>You sign in with your Google account. You must be 18 or older, or have permission from a parent or guardian.</li>
        <li>You are responsible for activity on your account. Keep your Google login secure.</li>
        <li>Give accurate information. One person, one account.</li>
      </ul>

      <h2>3. How payment works (Buyer Protection)</h2>
      <ol>
        <li>The buyer starts an order from the chat. The buyer and seller meet and the buyer inspects the item.</li>
        <li>When the buyer is satisfied, they tap &ldquo;I&rsquo;ve seen the product&rdquo; and pay through our
          payment provider, Paystack, by card or bank. Despr8 never sees or stores full card details.</li>
        <li>After payment, we hold the money. The seller is not paid yet.</li>
        <li>The buyer confirms receipt, either by tapping &ldquo;I&rsquo;ve received the item&rdquo; or by giving the
          seller their one-time handover code, which changes every minute. Never share the code before you have the
          item and are happy with it.</li>
        <li>On confirmation we release the seller&rsquo;s share to the seller&rsquo;s bank account.</li>
      </ol>
      <p>
        <b>Automatic release.</b> If the buyer does not confirm or report a problem within 3 days of paying, we treat
        the order as complete and release the money to the seller. Report a problem before then if something is wrong.
      </p>
      <p>
        <b>Only pay through Despr8 checkout.</b> Do not send money directly to a seller&rsquo;s account. Payments made
        outside the platform are not protected, and we cannot recover them.
      </p>

      <h2>4. Fees</h2>
      <p>
        We charge sellers a platform fee of 2% of the order price, deducted from the seller&rsquo;s payout. Buyers pay
        the listed price with no extra platform fee. Our payment provider may charge its own processing fees, which
        we bear unless we tell you otherwise. We will tell you before changing fees, and a change does not affect
        orders already paid.
      </p>

      <h2>5. Problems, disputes and refunds</h2>
      <ul>
        <li>A buyer can tap &ldquo;Report a problem&rdquo; after paying and before the order is completed. The money
          then stays held and is not released.</li>
        <li>The seller can also report a problem on an order.</li>
        <li>Our team reviews the chat and any evidence either side provides, then decides to release the money to the
          seller or refund the buyer.</li>
        <li>A refund goes back to the card or bank account the buyer paid with. Bank timing varies and can take
          several business days. Fees charged by the payment provider on the original payment may not be returned.</li>
        <li>Our decision settles the money held on our platform. It does not take away any legal rights you have
          against the other party.</li>
        <li>Giving us false information in a dispute can lead to suspension.</li>
      </ul>

      <h2>6. Chargebacks and reversed payments</h2>
      <p>
        If a payment is reversed after the seller has been paid, for example the buyer disputes it with their bank
        or card issuer, we may recover that amount from the seller, including by deducting it from future payouts.
        We may suspend accounts while this is resolved. Buyers must not file a bank dispute for an order that is
        already being handled through Despr8 without first telling us. Misusing chargebacks can lead to account
        closure.
      </p>

      <h2>7. Safe trading rules</h2>
      <ul>
        <li>Meet in a busy public place on campus. Inspect the item before you pay.</li>
        <li>Pay only through Despr8 checkout, and only after you have seen the item.</li>
        <li>Confirm receipt only when the item is in your hands.</li>
        <li>Report suspicious users or listings to us at support@despr8.com.ng.</li>
      </ul>
      <p>
        We cannot guarantee the quality, safety or legality of any item, or the identity or conduct of any user.
      </p>

      <h2>8. Listings and seller conduct</h2>
      <p>When you post a listing you confirm that you own the item or have the right to sell it, and that the title,
        description, price and photos are accurate. You must not list:</p>
      <ul>
        <li>Illegal items, drugs, weapons, or stolen or counterfeit goods.</li>
        <li>Leaked or stolen examination papers or answers for exams that have not yet been taken, or services that
          help others cheat in assessments.</li>
        <li>Adult content, hateful or harassing content, or anything that infringes someone else&rsquo;s rights.</li>
        <li>Anything that asks buyers to pay outside Despr8 checkout.</li>
      </ul>
      <p>
        Listings marked &ldquo;Final year sale&rdquo; are for final-year students only, based on the details in their
        verified profile. We may remove listings and suspend or close accounts that break these rules, at our
        discretion.
      </p>

      <h2>9. Seller payouts</h2>
      <ul>
        <li>To be paid, sellers must be verified and add a bank account in their name. You are responsible for
          entering correct bank details. We are not responsible for money sent to an account you entered wrongly.</li>
        <li>Payouts are sent after release, usually within minutes, but timing depends on our payment provider and the
          banks. Failed transfers are retried.</li>
        <li>We may delay or withhold a payout while we investigate suspected fraud, a dispute, a reversed payment or a
          legal request.</li>
        <li>You are responsible for any taxes that apply to your earnings.</li>
      </ul>

      <h2>10. Verified sellers</h2>
      <p>
        Sellers may apply for a verified badge by submitting information we ask for. Verification means we reviewed
        what was submitted at that time. It is not a guarantee of the seller&rsquo;s honesty, and it does not make us
        responsible for their listings or conduct. We can refuse or remove verification at any time.
      </p>

      <h2>11. Points and reviews</h2>
      <p>
        Completed orders can earn points and let the buyer review the seller. We may withhold or remove points and
        reviews that come from fake, repeated or self-arranged orders, and we may change how points work.
      </p>

      <h2>12. Campus giveaway</h2>
      <ul>
        <li>Entry is free. Every completed order at or above the minimum shown on the giveaway page gives the buyer
          and the seller one ticket. You do not pay anything extra to take part.</li>
        <li>Prizes are physical items. There is no cash prize.</li>
        <li>At each draw, every new ticket gets a chance at the odds published on the giveaway page. The draw uses a
          secure random number and each draw is recorded. If nobody wins, the prize stays open for the next draw. The
          odds may change, and the current odds are always shown on the page.</li>
        <li>Suspended or banned accounts cannot win. We may disqualify tickets from fake or abusive orders.</li>
        <li>The winner is contacted on WhatsApp and their first name is shown on the giveaway page.</li>
      </ul>

      <h2>13. Your content</h2>
      <p>
        You keep ownership of what you post (listings, photos, messages). You give us a non-exclusive, worldwide,
        royalty-free licence to host, display and distribute it as needed to run and promote the Service. You are
        responsible for your content.
      </p>

      <h2>14. Acceptable use</h2>
      <p>Do not scrape the Service, interfere with its security, create fake accounts, farm points or giveaway
        tickets with fake orders, harass others, or use the Service for anything unlawful.</p>

      <h2>15. Disclaimers and limits on liability</h2>
      <p>
        The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we
        are not liable for the quality, safety or legality of items or services sold by users, for user content, or
        for interruptions to the Service. Our liability for any order is limited to the amount held for that order.
        Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2>16. Suspension and ending your account</h2>
      <p>You can stop using the Service at any time and ask us to delete your account at support@despr8.com.ng. We may
        suspend or end access if you break these terms or put others at risk. Money held for an open order stays
        subject to section 5 even if an account is closed.</p>

      <h2>17. Changes</h2>
      <p>We may update these terms. The date at the top shows the latest version, and continued use after a change
        means you accept it.</p>

      <h2>18. Governing law</h2>
      <p>These terms are governed by the laws of the Federal Republic of Nigeria. Disputes are subject to the courts
        of Kaduna State, Nigeria.</p>

      <h2>19. Contact</h2>
      <p>Questions about these terms: support@despr8.com.ng. See also our <Link href="/privacy">Privacy Policy</Link>.</p>
    </article>
  );
}
