import { useState } from 'react';
import { usePool } from '@/lib/pool-store';
import PoolCard from '@/components/PoolCard';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Plus, TrendingUp } from 'lucide-react';
import { formatSDShort } from '@/lib/currency';
import PageSEO from '@/components/PageSEO';

export default function Index() {
  const { pools, loading } = usePool();
  const [filter, setFilter] = useState<'all' | 'open' | 'active' | 'completed'>('all');

  const filtered = pools.filter(p => filter === 'all' || p.status === filter);

  const totalPools = pools.length;
  const activePools = pools.filter(p => p.status === 'active').length;
  const totalVolume = pools.reduce((sum, p) => sum + p.total_pot, 0);

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <PageSEO title="Slotz Poolz" description="Join Slotz Poolz to pool money with friends, hit the slots together, and split the winnings in our collaborative gameplay pools." />
      <div className="container max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="font-display text-3xl md:text-4xl font-black text-gradient-gold tracking-wider mb-3">
            SLOTS POOL — Collaborative Slots &amp; Winnings
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto text-sm">
            Pool your money with friends, hit the slots together, and split the winnings.
          </p>

          <section aria-labelledby="stats-heading" className="mt-6">
            <h2 id="stats-heading" className="sr-only">Platform stats</h2>
            <div className="flex justify-center gap-6">
              {[
                { label: 'Pools', value: totalPools },
                { label: 'Active', value: activePools },
                { label: 'Volume', value: formatSDShort(totalVolume) },
              ].map(stat => (
                <div key={stat.label} className="text-center">
                  <p className="font-display text-lg font-bold text-foreground">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>
          </section>
        </motion.div>

        <div className="flex justify-center mb-6">
          <Link to="/create">
            <Button size="sm" className="font-display text-xs tracking-wider bg-primary text-primary-foreground hover:bg-gold-glow glow-gold">
              <Plus className="w-3.5 h-3.5 mr-1" /> New Pool
            </Button>
          </Link>
        </div>

        <div className="flex justify-center gap-1 mb-6">
          {(['all', 'open', 'active', 'completed'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filter === f
                  ? 'bg-primary/20 text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        <h2 className="sr-only">Available pools</h2>
        <div className="grid gap-3">
          {loading ? (
            <div className="text-center py-16 glass rounded-2xl">
              <p className="text-muted-foreground text-sm">Loading pools...</p>
            </div>
          ) : filtered.length > 0 ? (
            filtered.map((pool, i) => (
              <PoolCard key={pool.id} pool={pool} index={i} />
            ))
          ) : (
            <div className="text-center py-16 glass rounded-2xl">
              <TrendingUp className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No pools yet</p>
              <Link to="/create">
                <Button variant="outline" size="sm" className="mt-3 border-primary/30 text-primary">
                  Create the first one
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
