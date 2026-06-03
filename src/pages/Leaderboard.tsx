import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';
import { formatSD, CURRENCY_NAME } from '@/lib/currency';
import { Trophy, TrendingUp, Wallet } from 'lucide-react';
import PageSEO from '@/components/PageSEO';

interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  avatar_emoji: string;
  balance: number;
  total_winnings: number;
  pools_won: number;
}

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [tab, setTab] = useState<'winnings' | 'balance'>('winnings');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  async function fetchLeaderboard() {
    // Get all profiles
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_emoji, balance');

    if (!profiles) { setLoading(false); return; }

    // Get completed pools and their members to calculate winnings
    const { data: completedPools } = await supabase
      .from('pools')
      .select('id, winnings, max_players')
      .eq('status', 'completed');

    const { data: allMembers } = await supabase
      .from('pool_members')
      .select('user_id, pool_id');

    const completedPoolIds = new Set(completedPools?.map(p => p.id) || []);
    const poolMap = new Map(completedPools?.map(p => [p.id, p]) || []);

    // Calculate per-player winnings
    const userWinnings: Record<string, { total: number; count: number }> = {};
    if (allMembers) {
      // Group members by pool
      const poolMembers: Record<string, string[]> = {};
      for (const m of allMembers) {
        if (completedPoolIds.has(m.pool_id)) {
          if (!poolMembers[m.pool_id]) poolMembers[m.pool_id] = [];
          poolMembers[m.pool_id].push(m.user_id);
        }
      }
      // Split winnings
      for (const [poolId, members] of Object.entries(poolMembers)) {
        const pool = poolMap.get(poolId);
        if (!pool || pool.winnings <= 0) continue;
        const share = pool.winnings / members.length;
        for (const uid of members) {
          if (!userWinnings[uid]) userWinnings[uid] = { total: 0, count: 0 };
          userWinnings[uid].total += share;
          userWinnings[uid].count += 1;
        }
      }
    }

    const leaderboard: LeaderboardEntry[] = profiles.map(p => ({
      user_id: p.user_id,
      display_name: p.display_name,
      avatar_emoji: p.avatar_emoji,
      balance: p.balance,
      total_winnings: userWinnings[p.user_id]?.total ?? 0,
      pools_won: userWinnings[p.user_id]?.count ?? 0,
    }));

    setEntries(leaderboard);
    setLoading(false);
  }

  const sorted = [...entries].sort((a, b) =>
    tab === 'winnings' ? b.total_winnings - a.total_winnings : b.balance - a.balance
  );

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <PageSEO title="Leaderboard - Slotz Poolz" description="See the top players on Slotz Poolz ranked by winnings and current balance." />
      <div className="container max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-gradient-gold tracking-wider">
                LEADERBOARD
              </h1>
              <p className="text-xs text-muted-foreground">Top players on the platform</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            {([
              { key: 'winnings' as const, label: '🏆 By Winnings', icon: TrendingUp },
              { key: 'balance' as const, label: '💰 By Balance', icon: Wallet },
            ]).map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex-1 py-2.5 rounded-xl text-xs font-display font-semibold uppercase tracking-wider transition-all ${
                  tab === t.key
                    ? 'bg-primary/20 text-primary border border-primary/30'
                    : 'bg-secondary/30 text-muted-foreground hover:text-foreground border border-transparent'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Leaderboard */}
          <div className="glass rounded-2xl p-4">
            {loading ? (
              <p className="text-center text-sm text-muted-foreground py-8">Loading...</p>
            ) : sorted.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8">No players yet</p>
            ) : (
              <div className="space-y-2">
                {sorted.map((entry, i) => (
                  <motion.div
                    key={entry.user_id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 ${
                      i < 3 ? 'bg-primary/10 border border-primary/20' : 'bg-secondary/30'
                    }`}
                  >
                    <span className="w-6 text-center font-display font-bold text-sm text-muted-foreground">
                      {i < 3 ? medals[i] : `${i + 1}`}
                    </span>
                    <span className="text-xl">{entry.avatar_emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{entry.display_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {entry.pools_won} pool{entry.pools_won !== 1 ? 's' : ''} completed
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-primary">
                        {formatSD(tab === 'winnings' ? entry.total_winnings : entry.balance)}
                      </p>
                      <p className="text-[9px] text-muted-foreground uppercase">
                        {tab === 'winnings' ? 'won' : CURRENCY_NAME}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
