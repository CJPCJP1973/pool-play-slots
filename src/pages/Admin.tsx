import { useState, useEffect } from 'react';
import { usePool } from '@/lib/pool-store';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';
import { formatSD, formatSDShort, CURRENCY_NAME } from '@/lib/currency';
import SpotsPieChart from '@/components/SpotsPieChart';
import { Shield, Users, DollarSign, Trash2, TrendingUp, CheckCircle, XCircle, Clock, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link, Navigate } from 'react-router-dom';
import { toast } from 'sonner';

interface PendingTransaction {
  id: string;
  user_id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  status: string;
  cash_app_reference: string | null;
  created_at: string;
  profile?: { display_name: string; avatar_emoji: string } | null;
}

interface AgentRequest {
  id: string;
  name: string;
  requested_by: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
  profile?: { display_name: string; avatar_emoji: string } | null;
}

export default function Admin() {
  const { pools, deletePool } = usePool();
  const { isAdmin, loading } = useAuth();
  const [pendingTxs, setPendingTxs] = useState<PendingTransaction[]>([]);
  const [agentRequests, setAgentRequests] = useState<AgentRequest[]>([]);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    fetchPendingTransactions();
    fetchAgentRequests();

    const channel = supabase
      .channel('admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        fetchPendingTransactions();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agent_requests' }, () => {
        fetchAgentRequests();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [isAdmin]);

  async function fetchPendingTransactions() {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (data) {
      // Fetch profiles for each transaction
      const userIds = [...new Set(data.map(t => t.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_emoji')
        .in('user_id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]));
      setPendingTxs(data.map(t => ({ ...t, profile: profileMap.get(t.user_id) })) as PendingTransaction[]);
    }
  }

  async function fetchAgentRequests() {
    const { data } = await supabase
      .from('agent_requests')
      .select('*')
      .order('created_at', { ascending: true }) as { data: any[] | null };

    if (data) {
      const userIds = [...new Set(data.map((a: any) => a.requested_by))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_emoji')
        .in('user_id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]));
      setAgentRequests(data.map((a: any) => ({ ...a, profile: profileMap.get(a.requested_by) })));
    }
  }

  async function handleTransaction(txId: string, action: 'approved' | 'rejected') {
    setProcessing(txId);
    const { error } = await supabase
      .from('transactions')
      .update({ status: action, admin_notes: adminNotes[txId] || null })
      .eq('id', txId);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Transaction ${action}!`);
      fetchPendingTransactions();
    }
    setProcessing(null);
  }

  async function handleAgentRequest(id: string, action: 'approved' | 'rejected') {
    setProcessing(id);
    const { error } = await supabase
      .from('agent_requests')
      .update({ status: action, admin_notes: adminNotes[id] || null } as any)
      .eq('id', id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Agent ${action}!`);
      fetchAgentRequests();
    }
    setProcessing(null);
  }

  if (loading) return null;
  if (!isAdmin) return <Navigate to="/" replace />;

  const totalVolume = pools.reduce((sum, p) => sum + p.total_pot, 0);
  const totalPlayers = pools.reduce((sum, p) => sum + p.members.length, 0);
  const totalWinnings = pools.reduce((sum, p) => sum + p.winnings, 0);
  const openPools = pools.filter(p => p.status === 'open');

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="container max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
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

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { icon: DollarSign, label: `Volume (${CURRENCY_NAME})`, value: formatSDShort(totalVolume) },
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

          {/* Pending Transactions */}
          {pendingTxs.length > 0 && (
            <div className="glass rounded-2xl p-6 mb-6 border border-yellow-500/30">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-yellow-500" />
                <h2 className="font-display text-xs font-semibold text-yellow-500 uppercase tracking-widest">
                  Pending Transactions ({pendingTxs.length})
                </h2>
              </div>
              <div className="space-y-3">
                {pendingTxs.map(tx => (
                  <div key={tx.id} className="bg-secondary/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{tx.profile?.avatar_emoji || '🎰'}</span>
                        <div>
                          <p className="text-sm font-medium text-foreground">{tx.profile?.display_name || 'Unknown'}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {new Date(tx.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold ${tx.type === 'deposit' ? 'text-green-500' : 'text-orange-500'}`}>
                          {tx.type === 'deposit' ? '+' : '-'}{formatSD(tx.amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground uppercase">{tx.type}</p>
                      </div>
                    </div>
                    {tx.cash_app_reference && (
                      <p className="text-[10px] text-muted-foreground mb-2">Cash App: <span className="text-foreground">{tx.cash_app_reference}</span></p>
                    )}
                    <Input
                      placeholder="Admin notes (optional)"
                      value={adminNotes[tx.id] || ''}
                      onChange={e => setAdminNotes(prev => ({ ...prev, [tx.id]: e.target.value }))}
                      className="bg-secondary border-border text-xs mb-2"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={processing === tx.id}
                        onClick={() => handleTransaction(tx.id, 'approved')}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs"
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={processing === tx.id}
                        onClick={() => handleTransaction(tx.id, 'rejected')}
                        className="flex-1 text-xs"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Agent Requests */}
          {agentRequests.length > 0 && (
            <div className="glass rounded-2xl p-6 mb-6 border border-primary/30">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <h2 className="font-display text-xs font-semibold text-primary uppercase tracking-widest">
                  Agent Requests ({agentRequests.filter(a => a.status === 'pending').length} pending)
                </h2>
              </div>
              <div className="space-y-3">
                {agentRequests.map(agent => (
                  <div key={agent.id} className="bg-secondary/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{agent.profile?.avatar_emoji || '🎰'}</span>
                        <div>
                          <p className="text-sm font-medium text-foreground">{agent.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            Requested by {agent.profile?.display_name || 'Unknown'} · {new Date(agent.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-1 rounded-full uppercase ${
                        agent.status === 'pending' ? 'bg-primary/20 text-primary' :
                        agent.status === 'approved' ? 'bg-green-500/20 text-green-500' :
                        'bg-destructive/20 text-destructive'
                      }`}>
                        {agent.status}
                      </span>
                    </div>
                    {agent.status === 'pending' && (
                      <>
                        <Input
                          placeholder="Admin notes (optional)"
                          value={adminNotes[agent.id] || ''}
                          onChange={e => setAdminNotes(prev => ({ ...prev, [agent.id]: e.target.value }))}
                          className="bg-secondary border-border text-xs mb-2"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={processing === agent.id}
                            onClick={() => handleAgentRequest(agent.id, 'approved')}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs"
                          >
                            <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={processing === agent.id}
                            onClick={() => handleAgentRequest(agent.id, 'rejected')}
                            className="flex-1 text-xs"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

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
                    <p className="text-center text-[10px] text-muted-foreground">{formatSDShort(pool.buy_in)}/spot</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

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
                    <p className="text-sm font-medium text-foreground truncate">{pool.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {pool.members.length}/{pool.max_players} players · {formatSDShort(pool.total_pot)} pot · {pool.status}
                    </p>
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
