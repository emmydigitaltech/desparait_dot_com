import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/privacy" }, title: "Privacy Policy – Despr8" };

// Change this in one place once the company registration is approved.
const OPERATOR = "DESPR8";

export default function Privacy() {
  return (
    <article className="dp-legal">
      <h1>Privacy Policy</h1>
      <p className="dp-meta">Effective date: 9 December 2026</p>

      <p>
        This policy explains what personal data Despr8 (&ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, why, and the
        choices you have. We are the data controller: {OPERATOR}, Nigeria. Contact: support@despr8.com.ng. We handle
        personal data in line with the Nigeria Data Protection Act 2023.
      </p>

      <h2>1. What we collect</h2>
      <ul>
        <li><b>From Google sign-in:</b> your name, email address and profile picture.</li>
        <li><b>Profile details you add:</b> for example your campus, phone number and WhatsApp number, if you provide them.</li>
        <li><b>Student details:</b> your matric number and admission year, kept private. We use them to work out your
          department and level, for example to tell whether you are a final-year student.</li>
        <li><b>Listings and messages:</b> titles, descriptions, prices, photos, and the messages you send in chats.</li>
        <li><b>Orders and payments:</b> the items you order, order status, amounts, payment references, refunds,
          disputes, handover and confirmation records, and reviews. Card and bank details you enter at checkout go
          directly to our payment provider, Paystack. We do not see or store your full card number.</li>
        <li><b>Seller payout details:</b> if you sell, the bank name, account number and account name you give us so we
          can pay you.</li>
        <li><b>Seller verification:</b> if you apply to be a verified seller, the information and documents you
          submit for that review.</li>
        <li><b>Giveaway and points:</b> your tickets, points and, if you win a giveaway, the contact details needed to
          deliver the prize.</li>
        <li><b>Technical data:</b> device and browser type, IP address, and cookies or similar storage that keep you
          signed in and remember your settings.</li>
      </ul>

      <h2>2. How we use it</h2>
      <ul>
        <li>To create your account and sign you in.</li>
        <li>To show your listings and let buyers and sellers chat and arrange meet-ups.</li>
        <li>To take payments, hold them, release them to sellers, and process refunds.</li>
        <li>To review verification requests, resolve disputes, and keep the marketplace safe, including preventing
          fraud, fake orders and abuse.</li>
        <li>To run points, reviews and the campus giveaway.</li>
        <li>To meet legal, accounting and regulatory obligations.</li>
        <li>To respond to support requests and improve the Service.</li>
      </ul>
      <p>We do not sell your personal data and we do not use it for advertising.</p>

      <h2>3. Google user data</h2>
      <p>
        We use your Google account information only to sign you in and create your Despr8 profile. We do not use
        Google user data for advertising, and we do not transfer it to others except as needed to run the Service
        (for example, our hosting and database provider) or as required by law. Our use of information received from
        Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements.
      </p>

      <h2>4. Who sees your information</h2>
      <ul>
        <li><b>Other users:</b> your name, profile picture, verified status, ratings and listings are visible on the
          Service. Your email address, phone number, matric number and bank details are not shown to other users. In
          an order, the other party sees only what is needed to complete it. A giveaway winner&rsquo;s first name is
          shown publicly.</li>
        <li><b>Payment provider:</b> Paystack processes payments, refunds and seller payouts for us, and receives the
          details needed to do that, such as payment amounts, references, and the seller&rsquo;s bank account. Paystack
          has its own privacy policy.</li>
        <li><b>Service providers:</b> we use Supabase to host our database, authentication and file storage, and
          Vercel to host the website. They process data only on our behalf.</li>
        <li><b>Our team:</b> staff with admin access can see order, dispute and verification information when needed
          to review a case.</li>
        <li><b>Legal reasons:</b> we may disclose information if the law requires it, to respond to a lawful request,
          or to protect users&rsquo; safety and prevent fraud.</li>
      </ul>

      <h2>5. Where your data is stored</h2>
      <p>Our providers may store data on servers outside Nigeria. Where that happens we take steps to keep it
        protected, as required by Nigerian data protection law.</p>

      <h2>6. How long we keep it</h2>
      <p>We keep account and listing data while your account is active. Verification documents are kept only as long
        as needed to complete and record the review, up to 2 weeks. We keep order, payment and dispute records for as
        long as needed for accounting, dispute handling and legal purposes, even after you close your account. When you
        delete your account we delete or anonymise the rest of your data within 30 days, except where we must keep
        something for legal or safety reasons.</p>

      <h2>7. Security</h2>
      <p>We use access controls and encrypted connections to protect your data. Handover codes are one-time and
        change every minute. No online service is completely secure, so please protect your Google account too.</p>

      <h2>8. Your rights</h2>
      <p>
        You can ask us to access, correct or delete your personal data, to restrict or object to certain uses, and
        to withdraw consent where we rely on it. Email support@despr8.com.ng and we will respond within a reasonable
        time. Some records, such as payments, may have to be kept. You also have the right to complain to the Nigeria
        Data Protection Commission.
      </p>

      <h2>9. Children</h2>
      <p>Despr8 is for adults aged 18 and over. We do not knowingly collect data from children. If you believe a
        child has given us data, contact us and we will delete it.</p>

      <h2>10. Cookies and local storage</h2>
      <p>We use only what is needed to sign you in, keep your session secure, and remember settings such as whether
        you are viewing the site as a buyer or seller and whether you have dismissed a notice. We do not use
        advertising cookies.</p>

      <h2>11. Changes</h2>
      <p>If we change this policy we will update the date above and, for significant changes, tell you on the
        Service.</p>

      <p>See also our <Link href="/terms">Terms of Service</Link>.</p>
    </article>
  );
}
