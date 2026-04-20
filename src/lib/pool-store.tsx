import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface PoolData {
  id: string;
  name: string;
  creator_id: string;
  creator_name?: string;
  buy_in: number;
  max_players: number;
  status: 'open' | 'active' | 'completed';
  total_pot: number;
  winnings: number;
  agent?: string | null;
  provider?: string | null;
  description?: string | null;
  created_at: string;
  ended_at?: string | null;
  members: {
    id: string;
    user_id: string;
    display_name: string;
    avatar_emoji: string;
    buy_in: number;
    joined_at: string;
  }[];
}

interface PoolState {
  pools: PoolData[];
  loading: boolean;
  createPool: (name: string, buyIn: number, maxPlayers: number, agent?: string, provider?: string, description?: string) => Promise<string | null>;
  joinPool: (poolId: string) => Promise<void>;
  startSession: (poolId: string) => Promise<void>;
  endSession: (poolId: string, winnings: number) => Promise<void>;
  deletePool: (poolId: string) => Promise<void>;
  updateDescription: (poolId: string, description: string) => Promise<void>;
  refreshPools: () => Promise<void>;
}

const PoolContext = createContext<PoolState | null>(null);

export function PoolProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const [pools, setPools] = useState<PoolData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPools = useCallback(async () => {
    const { data: poolsData } = await supabase
      .from('pools')
      .select('*')
      .order('created_at', { ascending: false });

    if (!poolsData) { setLoading(false); return; }

    const poolIds = poolsData.map(p => p.id);
    const { data: membersData } = await supabase
      .from('pool_members')
      .select('*')
      .in('pool_id', poolIds);

    const memberUserIds = [...new Set((membersData || []).map(m => m.user_id))];
    const creatorIds = [...new Set(poolsData.map(p => p.creator_id))];
    const allUserIds = [...new Set([...memberUserIds, ...creatorIds])];

    const { data: profilesData } = await supabase
      .from('public_profiles')
      .select('user_id, display_name, avatar_emoji')
      .in('user_id', allUserIds);

    const profileMap = new Map((profilesData || []).map(p => [p.user_id, p]));

    const enrichedPools: PoolData[] = poolsData.map(pool => ({
      ...pool,
      status: pool.status as PoolData['status'],
      creator_name: profileMap.get(pool.creator_id)?.display_name || 'Unknown',
      members: (membersData || [])
        .filter(m => m.pool_id === pool.id)
        .map(m => {
          const prof = profileMap.get(m.user_id);
          return {
            ...m,
            display_name: prof?.display_name || 'Unknown',
            avatar_emoji: prof?.avatar_emoji || '🎰',
          };
        }),
    }));

    setPools(enrichedPools);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPools();

    const channel = supabase
      .channel('pools-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pools' }, () => fetchPools())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_members' }, () => fetchPools())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchPools]);

  const createPool = useCallback(async (name: string, buyIn: number, maxPlayers: number, agent?: string, provider?: string, description?: string) => {
    if (!user) return null;

    const { data: pool, error } = await supabase
      .from('pools')
      .insert({ name, buy_in: buyIn, max_players: maxPlayers, creator_id: user.id, total_pot: buyIn, agent: agent || null, provider: provider || null, description: description?.trim() || null } as any)
      .select()
      .single();

    if (error || !pool) return null;

    await supabase.from('pool_members').insert({
      pool_id: pool.id,
      user_id: user.id,
      buy_in: buyIn,
    });

    return pool.id;
  }, [user]);

  const joinPool = useCallback(async (poolId: string) => {
    if (!user) return;

    const { error } = await supabase.rpc('join_pool', { _pool_id: poolId });
    if (error) {
      console.error('Failed to join pool:', error.message);
      throw new Error(error.message);
    }
  }, [user]);

  const startSession = useCallback(async (poolId: string) => {
    await supabase.from('pools').update({ status: 'active' }).eq('id', poolId);
  }, []);

  const endSession = useCallback(async (poolId: string, winnings: number) => {
    await supabase
      .from('pools')
      .update({ status: 'completed', winnings, ended_at: new Date().toISOString() })
      .eq('id', poolId);
  }, []);

  const deletePool = useCallback(async (poolId: string) => {
    await supabase.from('pools').delete().eq('id', poolId);
  }, []);

  const updateDescription = useCallback(async (poolId: string, description: string) => {
    const { error } = await supabase
      .from('pools')
      .update({ description: description.trim() || null } as any)
      .eq('id', poolId);
    if (error) throw new Error(error.message);
  }, []);

  return (
    <PoolContext.Provider value={{ pools, loading, createPool, joinPool, startSession, endSession, deletePool, updateDescription, refreshPools: fetchPools }}>
      {children}
    </PoolContext.Provider>
  );
}

export function usePool() {
  const ctx = useContext(PoolContext);
  if (!ctx) throw new Error('usePool must be used within PoolProvider');
  return ctx;
}
