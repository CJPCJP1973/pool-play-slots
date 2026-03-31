import { usePool } from '@/lib/pool-store';
import { motion } from 'framer-motion';
import { formatSDShort, CURRENCY_NAME } from '@/lib/currency';
import SpotsPieChart from '@/components/SpotsPieChart';
import { Shield, Users, DollarSign, Trash2, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export default function Admin() {
  const { pools, deletePool } = usePool();

  const totalVolume = pools.reduce((sum, p) => sum + p.totalPot, 0);
  const totalPlayers = pools.reduce((sum, p) => sum + p.members.length, 0);
  const totalWinnings = pools.reduce((sum, p) => sum + p.winnings, 0);
  const openPools = pools.filter(p => p.status === 'open');

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="container max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Admin Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-gradient-gold tracking-wider">
                ADMIN PANEL
              </h1>
              <p className="text-xs text-muted-foreground">Welcome, Admin 👑</p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { icon: DollarSign, label: `Total Volume (${CURRENCY_NAME})`, value: formatSDShort(totalVolume) },
              { icon: Users, label: 'Total Players', value: totalPlayers },
              { icon: TrendingUp, label: 'Total Winnings', value: formatSDShort(totalWinnings) },
              { icon: Shield, label: 'Total Pools', value: pools.length },
            ].map(stat => (
              <div key={stat.label} className="glass rounded-xl p-4 text-center">
                <stat.icon className="w-4 h-4 text-primary mx-auto mb-2" />
                <p className="font-display text-lg font-bold text-foreground">{stat.value}</p>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Open Pools Spots Pie Charts */}
          {openPools.length > 0 && (
            <div className="glass rounded-2xl p-6 mb-6">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
                Available Spots for Sale
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {openPools.map(pool => (
                  <Link key={pool.id} to={`/pool/${pool.id}`} className="block hover:opacity-80 transition-opacity">
                    <SpotsPieChart pool={pool} size={100} />
                    <p className="text-center text-xs font-medium text-foreground mt-2 truncate">{pool.name}</p>
                    <p className="text-center text-[10px] text-muted-foreground">{formatSDShort(pool.buyIn)}/spot</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* All Pools Management */}
          <div className="glass rounded-2xl p-6">
            <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
              Manage Pools
            </h2>
            <div className="space-y-2">
              {pools.map(pool => (
                <motion.div
                  key={pool.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center justify-between bg-secondary/30 rounded-lg px-4 py-3"
                >
                  <Link to={`/pool/${pool.id}`} className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="text-sm font-medium text-foreground truncate">{pool.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {pool.members.length}/{pool.maxPlayers} players · {formatSDShort(pool.totalPot)} pot · {pool.status}
                        </p>
                      </div>
                    </div>
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deletePool(pool.id)}
                    className="text-destructive hover:bg-destructive/10 shrink-0 ml-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </motion.div>
              ))}
              {pools.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">No pools yet</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
