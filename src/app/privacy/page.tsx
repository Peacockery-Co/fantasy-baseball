import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What fbanon.com and the FBA Trades Chrome extension do with your information.",
};

export default function PrivacyPage() {
  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="panel privacy">
          <h1>Privacy policy</h1>
          <p className="league-meta">Effective December 21, 2026</p>
          <p>
            This policy covers fbanon.com, the site for the Fantasy Baseballers Anonymous league, and the FBA Trades
            Chrome extension. Neither is affiliated with or endorsed by ESPN.
          </p>

          <h2>The FBA Trades extension</h2>
          <p>
            The extension sends fantasy trades that you approve to ESPN, using the ESPN login already in your browser.
          </p>
          <ul>
            <li>
              It reads your ESPN <code>SWID</code> cookie, an account identifier, to find your team. The SWID is sent
              only to ESPN. It is never sent to fbanon.com.
            </li>
            <li>
              It does not read your <code>espn_s2</code> login cookie or your ESPN password. Your browser attaches your
              ESPN cookies to requests to ESPN, as it does when you visit ESPN.
            </li>
            <li>
              It reads your league’s name, team names, rosters and your pending trades from ESPN, and hands them to the
              fbanon.com page open in your browser so it can show them. That page does not send them to our server.
            </li>
            <li>A trade is sent only after you approve it in the extension’s window.</li>
            <li>The extension does not save your information, track your browsing, or include analytics or ads.</li>
          </ul>

          <h2>The fbanon.com site</h2>
          <ul>
            <li>
              League history read from ESPN: team and owner names, ESPN owner IDs, rosters, scores, standings, drafts
              and trades.
            </li>
            <li>
              Player photos load in your browser from ESPN’s image CDN, using the player IDs already stored with the
              roster.
            </li>
            <li>Your email address, if you were invited to sign in before invites were removed.</li>
            <li>
              The ESPN cookies the commissioner provides to sync the league. They are stored encrypted and used to read
              league data.
            </li>
            <li>
              If you pasted your own ESPN cookies into this site before the extension existed, the encrypted copy is no
              longer used. You can ask for it to be deleted.
            </li>
            <li>
              A cookie that remembers which team your ESPN login owns, for up to a year. The commissioner also gets a sign-in
              cookie for 12 hours. Draft board display choices are saved in your browser.
            </li>
          </ul>

          <h2>Sharing</h2>
          <p>
            We do not sell your information or use it for advertising or credit decisions. It is handled by the services
            that run the site (hosting and database) and by ESPN when you use ESPN features. League
            information such as team names, owner names and results is shown on the site.
          </p>
          <p>
            The extension’s use of information follows the Chrome Web Store User Data Policy, including its Limited Use
            requirements.
          </p>

          <h2>Your choices</h2>
          <p>
            You can remove the extension at any time in Chrome. <a href="mailto:michael@peacockery.co">Contact Us</a> to see or delete information the site holds about you.{" "}
            Changes to this policy will be posted on this page.
          </p>
        </section>
      </div>
    </main>
  );
}
