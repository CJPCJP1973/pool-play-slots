import PageSEO from '@/components/PageSEO';

export default function Rules() {
  return (
    <div className="min-h-screen pt-24 pb-12 px-4 max-w-2xl mx-auto">
      <PageSEO title="Rules - Slotz Poolz" description="Learn the site rules and gameplay guidelines for Slotz Poolz collaborative slots pools." />
      <h1 className="font-display text-2xl font-bold text-gradient-gold mb-6">Site Rules</h1>
      <div className="glass rounded-2xl p-6 prose prose-invert prose-sm max-w-none">
        <p className="text-muted-foreground">Rules content coming soon…</p>
      </div>
    </div>
  );
}
