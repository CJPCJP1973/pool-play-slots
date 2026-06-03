import PageSEO from '@/components/PageSEO';

export default function Terms() {
  return (
    <div className="min-h-screen pt-24 pb-12 px-4 max-w-2xl mx-auto">
      <PageSEO title="Terms of Service - Slotz Poolz" description="Read the Slotz Poolz Terms of Service. Understand the rules for using our collaborative slots pool platform." />
      <h1 className="font-display text-2xl font-bold text-gradient-gold mb-6">Terms of Service</h1>
      <div className="glass rounded-2xl p-6 prose prose-invert prose-sm max-w-none space-y-4 text-foreground">
        <section>
          <h2 className="font-display text-lg text-gradient-gold">1. Eligibility</h2>
          <p className="text-muted-foreground">
            You must be at least 21 years old and legally permitted to participate in
            real-money gameplay in your jurisdiction to use Slotz Poolz. By creating
            an account you confirm you meet these requirements.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">2. SlotzDollarz (S$)</h2>
          <p className="text-muted-foreground">
            All in-app transactions use SlotzDollarz, pegged 1:1 with USD. Deposits
            are processed manually via Cash App. Withdrawals require admin approval
            and are paid out to your verified Cash App handle.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">3. Pool Play</h2>
          <p className="text-muted-foreground">
            When you join a pool, your buy-in is locked in escrow until the session
            settles. Winnings are split proportionally among members based on each
            player's share of the total pot, after any platform fees.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">4. Verification</h2>
          <p className="text-muted-foreground">
            Pool creators must upload screenshot evidence of session start and end.
            Failure to provide verification may result in refunds to members and
            account restrictions for the creator.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">5. Prohibited Conduct</h2>
          <p className="text-muted-foreground">
            Fraud, collusion, fake verification screenshots, and abusive behavior
            are not permitted and may result in account suspension, balance
            forfeiture, and loss of pending withdrawals.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg text-gradient-gold">6. Limitation of Liability</h2>
          <p className="text-muted-foreground">
            Slotz Poolz is provided "as is". We are not liable for losses arising
            from third-party slot operators, payment processors, or user disputes
            outside the platform.
          </p>
        </section>
      </div>
    </div>
  );
}
