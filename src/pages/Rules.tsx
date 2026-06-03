import PageSEO from '@/components/PageSEO';

export default function Rules() {
  return (
    <div className="min-h-screen pt-24 pb-12 px-4 max-w-2xl mx-auto">
      <PageSEO title="Rules - Slotz Poolz" description="Learn the site rules and gameplay guidelines for Slotz Poolz collaborative slots pools." />
      <h1 className="font-display text-2xl font-bold text-gradient-gold mb-6">Site Rules</h1>
      <div className="glass rounded-2xl p-6 prose prose-invert prose-sm max-w-none space-y-4 text-foreground">
        <section>
          <h2 className="font-display text-lg text-gradient-gold">Creating a Pool</h2>
          <p className="text-muted-foreground">
            Choose a verified slot agent or online provider, set the buy-in amount
            and number of seats, and add a description so players know the bet
            sizing and session plan. Your own buy-in is locked when the pool opens.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">Joining a Pool</h2>
          <p className="text-muted-foreground">
            Pick an open pool and confirm your buy-in. Funds are moved from your
            wallet into pool escrow immediately. If the pool fails to fill or is
            cancelled, your buy-in is automatically refunded.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">Verification</h2>
          <p className="text-muted-foreground">
            The creator must upload a starting-balance screenshot before play and an
            ending-balance screenshot when the session is done. Both are required
            before winnings are distributed.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">Splitting Winnings</h2>
          <p className="text-muted-foreground">
            Net winnings (ending balance minus starting balance) are split among
            members proportionally to their buy-in share. Losses come out of the
            pool — original buy-ins are not refunded after the session starts.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">Fair Play</h2>
          <p className="text-muted-foreground">
            One account per person. No collusion, doctored screenshots, or
            off-platform side deals. Reports of misconduct are reviewed by admins
            and may result in shadow bans or balance forfeiture.
          </p>
        </section>
      </div>
    </div>
  );
}
