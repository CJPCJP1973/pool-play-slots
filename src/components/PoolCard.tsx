import { SlotPool } from '@/lib/types';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, DollarSign, Clock } from 'lucide-react';
import { formatSDShort } from '@/lib/currency';
import SpotsPieChart from '@/components/SpotsPieChart';

interface PoolCardProps {
  pool: SlotPool;
  index: number;
}

export default function PoolCard({ pool, index }: PoolCardProps) {
  const statusConfig = {
    open: { label: 'Open', className: 'bg-win/20 text-win' },
    active: { label: 'In Session', className: 'bg-primary/20 text-primary' },
    completed: { label: 'Completed', className: 'bg-muted text-muted-foreground' },
  };

  const status = statusConfig[pool.status];
  const profit = pool.winnings - pool.totalPot;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
    >
      <Link to={`/pool/${pool.id}`} className="block group">
        <div className="glass rounded-xl p-5 transition-all duration-300 hover:border-primary/30 hover:glow-gold">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-display text-sm font-semibold tracking-wide text-foreground group-hover:text-gradient-gold transition-colors">
                {pool.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">by {pool.creator}</p>
            </div>
            <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider ${status.className}`}>
              {status.label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Buy-in</p>
                <p className="text-sm font-semibold text-foreground">{formatSDShort(pool.buyIn)}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Players</p>
                <p className="text-sm font-semibold text-foreground">
                  {pool.members.length}/{pool.maxPlayers}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Pot</p>
                <p className="text-sm font-semibold text-foreground">{formatSDShort(pool.totalPot)}</p>
              </div>
            </div>
          </div>

          {/* Mini pie chart for open pools */}
          {pool.status === 'open' && pool.members.length < pool.maxPlayers && (
            <div className="mt-3 pt-3 border-t border-border">
              <SpotsPieChart pool={pool} size={80} />
            </div>
          )}

          {pool.status === 'completed' && (
            <div className={`mt-3 pt-3 border-t border-border text-center ${profit >= 0 ? 'text-win' : 'text-loss'}`}>
              <span className="text-xs font-medium">
                {profit >= 0 ? '🎉 Profit' : '📉 Loss'}: {profit >= 0 ? '+' : ''}{formatSDShort(profit)}
              </span>
              <span className="text-xs text-muted-foreground ml-2">
                ({formatSDShort(pool.winnings / pool.members.length)}/player)
              </span>
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
