import { useState, useEffect } from 'react';
import { usePool } from '@/lib/pool-store';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { motion } from 'framer-motion';
import { formatSD, formatSDShort, CURRENCY_NAME } from '@/lib/currency';
import SpotsPieChart from '@/components/SpotsPieChart';
import {
  Shield, Users, DollarSign, Trash2, TrendingUp, CheckCircle, XCircle,
  Clock, ShieldCheck, Crown, Eye, Edit3, UserMinus, Save, X, Camera, Ban,
  ScrollText, ArrowDownCircle, ArrowUpCircle
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

interface UserProfile {
  user_id: string;
  display_name: string;
  avatar_emoji: string;
  balance: number;
  created_at: string;
  is_shadow_banned?: boolean;
}

interface ScreenshotRecord {
  id: string;
  pool_id: string;
  image_url: string;
  type: string;
  uploaded_by: string;
  created_at: string;
  pool_name?: string;
  uploader_name?: string;
}

interface ActivityLogEntry {
  id: string;
  admin_id: string;
  action: string;
  target_user_id: string | null;
  details: any;
  created_at: string;
  admin_name?: string;
  target_name?: string;
}

export default function Admin() {
  const { pools, deletePool } = usePool();
  const { isAdmin, loading, user } = useAuth();
  const [pendingTxs, setPendingTxs] = useState<PendingTransaction[]>([]);
  const [agentRequests, setAgentRequests] = useState<AgentRequest[]>([]);
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState<string | null>(null);

  // God Mode state
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [newAgentName, setNewAgentName] = useState('');
  const [editingBalance, setEditingBalance] = useState<string | null>(null);
  const [newBalance, setNewBalance] = useState('');
  const [viewingUser, setViewingUser] = useState<string | null>(null);
  const [userPools, setUserPools] = useState<any[]>([]);
  const [userTxs, setUserTxs] = useState<any[]>([]);
  const [editingPool, setEditingPool] = useState<string | null>(null);
  const [poolEdits, setPoolEdits] = useState<Record<string, any>>({});
  const [screenshots, setScreenshots] = useState<ScreenshotRecord[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchPendingTransactions();
    fetchAgentRequests();
    fetchAllUsers();
    fetchScreenshots();
    fetchActivityLog();
    const channel = supabase
      .channel('admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        fetchPendingTransactions();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agent_requests' }, () => {
        fetchAgentRequests();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchAllUsers();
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

  async function fetchAllUsers() {
    const { data } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_emoji, balance, created_at, is_shadow_banned')
      .order('created_at', { ascending: false });
    if (data) setAllUsers(data as UserProfile[]);
  }

  async function fetchScreenshots() {
    const { data } = await supabase
      .from('session_screenshots')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) {
      const poolIds = [...new Set(data.map(s => s.pool_id))];
      const userIds = [...new Set(data.map(s => s.uploaded_by))];
      const [{ data: poolsData }, { data: profilesData }] = await Promise.all([
        supabase.from('pools').select('id, name').in('id', poolIds),
        supabase.from('profiles').select('user_id, display_name').in('user_id', userIds),
      ]);
      const poolMap = new Map(poolsData?.map(p => [p.id, p.name]));
      const profileMap = new Map(profilesData?.map(p => [p.user_id, p.display_name]));
      setScreenshots(data.map(s => ({
        ...s,
        pool_name: poolMap.get(s.pool_id) || 'Unknown',
        uploader_name: profileMap.get(s.uploaded_by) || 'Unknown',
      })));
    }
  }

  async function fetchActivityLog() {
    const { data } = await supabase
      .from('admin_activity_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (data) {
      const userIds = [...new Set([...data.map(a => a.admin_id), ...data.filter(a => a.target_user_id).map(a => a.target_user_id as string)])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .in('user_id', userIds);
      const profileMap = new Map(profiles?.map(p => [p.user_id, p.display_name]));
      setActivityLog(data.map(a => ({
        ...a,
        admin_name: profileMap.get(a.admin_id) || 'Unknown',
        target_name: a.target_user_id ? profileMap.get(a.target_user_id) || 'Unknown' : null,
      })));
    }
  }

  async function handleToggleShadowBan(userId: string, banned: boolean) {
    setProcessing(userId);
    const { error } = await supabase.rpc('admin_toggle_shadow_ban', { _user_id: userId, _banned: banned });
    if (error) toast.error(error.message);
    else { toast.success(banned ? 'User shadow banned!' : 'Shadow ban removed!'); fetchAllUsers(); }
    setProcessing(null);
  }

  async function handleTransaction(txId: string, action: 'approved' | 'rejected') {
    setProcessing(txId);
    const { error } = await supabase
      .from('transactions')
      .update({ status: action, admin_notes: adminNotes[txId] || null })
      .eq('id', txId);

    if (error) toast.error(error.message);
    else { toast.success(`Transaction ${action}!`); fetchPendingTransactions(); }
    setProcessing(null);
  }

  async function handleAgentRequest(id: string, action: 'approved' | 'rejected') {
    setProcessing(id);
    const { error } = await supabase
      .from('agent_requests')
      .update({ status: action, admin_notes: adminNotes[id] || null } as any)
      .eq('id', id);

    if (error) toast.error(error.message);
    else { toast.success(`Agent ${action}!`); fetchAgentRequests(); }
    setProcessing(null);
  }

  async function handleDeleteAgent(id: string) {
    setProcessing(id);
    const { error } = await supabase.from('agent_requests').delete().eq('id', id);
    if (error) toast.error(error.message);
    else { toast.success('Agent deleted!'); fetchAgentRequests(); }
    setProcessing(null);
  }

  async function handleAddAgent() {
    const name = newAgentName.trim();
    if (!name) { toast.error('Enter an agent name'); return; }
    setProcessing('add-agent');
    const { error } = await supabase
      .from('agent_requests')
      .insert({ name, requested_by: user!.id, status: 'approved' } as any);
    if (error) toast.error(error.message);
    else { toast.success(`Agent "${name}" added!`); setNewAgentName(''); fetchAgentRequests(); }
    setProcessing(null);
  }

  async function handleSetBalance(userId: string) {
    const val = parseFloat(newBalance);
    if (isNaN(val) || val < 0) { toast.error('Invalid balance'); return; }
    setProcessing(userId);
    const { error } = await supabase.rpc('admin_set_balance', { _user_id: userId, _new_balance: val });
    if (error) toast.error(error.message);
    else { toast.success('Balance updated!'); fetchAllUsers(); }
    setEditingBalance(null);
    setNewBalance('');
    setProcessing(null);
  }

  async function viewUserDetails(userId: string) {
    setViewingUser(userId);
    // Fetch user's pools
    const { data: memberData } = await supabase
      .from('pool_members')
      .select('*, pools(*)')
      .eq('user_id', userId);
    setUserPools(memberData || []);

    // Fetch user's transactions
    const { data: txData } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    setUserTxs(txData || []);
  }

  async function handleRemoveMember(memberId: string) {
    setProcessing(memberId);
    const { error } = await supabase.rpc('admin_remove_member', { _member_id: memberId });
    if (error) toast.error(error.message);
    else { toast.success('Member removed & buy-in refunded!'); if (viewingUser) viewUserDetails(viewingUser); }
    setProcessing(null);
  }

  async function handleUpdatePool(poolId: string) {
    const edits = poolEdits[poolId];
    if (!edits) return;
    setProcessing(poolId);
    const updateData: any = {};
    if (edits.status) updateData.status = edits.status;
    if (edits.winnings !== undefined) updateData.winnings = parseFloat(edits.winnings);
    if (edits.name) updateData.name = edits.name;

    const { error } = await supabase.from('pools').update(updateData).eq('id', poolId);
    if (error) toast.error(error.message);
    else { toast.success('Pool updated!'); setEditingPool(null); setPoolEdits(prev => { const n = { ...prev }; delete n[poolId]; return n; }); }
    setProcessing(null);
  }

  if (loading) return null;
  if (!isAdmin) return <Navigate to="/" replace />;

  const totalVolume = pools.reduce((sum, p) => sum + p.total_pot, 0);
  const totalPlayers = pools.reduce((sum, p) => sum + p.members.length, 0);
  const totalWinnings = pools.reduce((sum, p) => sum + p.winnings, 0);
  const openPools = pools.filter(p => p.status === 'open');
  const viewedUser = allUsers.find(u => u.user_id === viewingUser);

  // Financial totals from activity log
  const totalIn = activityLog
    .filter(a => a.action === 'deposit_approved')
    .reduce((s, a) => s + (Number(a.details?.amount) || 0), 0);
  const totalOut = activityLog
    .filter(a => a.action === 'withdrawal_approved')
    .reduce((s, a) => s + (Number(a.details?.amount) || 0), 0);
  const totalRake = activityLog
    .filter(a => a.action === 'rake_collected')
    .reduce((s, a) => s + (Number(a.details?.rake_amount) || 0), 0);

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="container max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Crown className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-gradient-gold tracking-wider">
                GOD MODE
              </h1>
              <p className="text-xs text-muted-foreground">Full control. Handle with care. 👑</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { icon: DollarSign, label: `Volume (${CURRENCY_NAME})`, value: formatSDShort(totalVolume) },
              { icon: Users, label: 'Total Players', value: allUsers.length },
              { icon: TrendingUp, label: 'Total Winnings', value: formatSDShort(totalWinnings) },
              { icon: Shield, label: 'Total Pools', value: pools.length },
            ].map(stat => (
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
            {[
              { icon: DollarSign, label: `Volume (${CURRENCY_NAME})`, value: formatSDShort(totalVolume) },
              { icon: Users, label: 'Total Players', value: allUsers.length },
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

          {/* Financial totals */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="glass rounded-xl p-4 text-center border border-green-500/20">
              <ArrowDownCircle className="w-4 h-4 text-green-500 mx-auto mb-1" />
              <p className="font-display text-lg font-bold text-green-500">{formatSDShort(totalIn)}</p>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Total $ In</p>
            </div>
            <div className="glass rounded-xl p-4 text-center border border-orange-500/20">
              <ArrowUpCircle className="w-4 h-4 text-orange-500 mx-auto mb-1" />
              <p className="font-display text-lg font-bold text-orange-500">{formatSDShort(totalOut)}</p>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Total $ Out</p>
            </div>
            <div className="glass rounded-xl p-4 text-center border border-primary/30">
              <Crown className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="font-display text-lg font-bold text-primary">{formatSDShort(totalRake)}</p>
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Rake (5%)</p>
            </div>
          </div>

          <Tabs defaultValue="transactions" className="w-full">
            <TabsList className="w-full grid grid-cols-7 mb-4">
              <TabsTrigger value="transactions" className="text-[10px]">
                💸 Txns {pendingTxs.length > 0 && `(${pendingTxs.length})`}
              </TabsTrigger>
              <TabsTrigger value="users" className="text-[10px]">👥 Users</TabsTrigger>
              <TabsTrigger value="pools" className="text-[10px]">🎰 Pools</TabsTrigger>
              <TabsTrigger value="agents" className="text-[10px]">🤖 Agents</TabsTrigger>
              <TabsTrigger value="screenshots" className="text-[10px]">📸 Screens</TabsTrigger>
              <TabsTrigger value="bans" className="text-[10px]">🚫 Bans</TabsTrigger>
              <TabsTrigger value="activity" className="text-[10px]">📋 Log</TabsTrigger>
            </TabsList>

            {/* TRANSACTIONS TAB */}
            <TabsContent value="transactions">
              {pendingTxs.length > 0 ? (
                <div className="space-y-3">
                  {pendingTxs.map(tx => (
                    <div key={tx.id} className="glass rounded-xl p-4 border border-yellow-500/30">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{tx.profile?.avatar_emoji || '🎰'}</span>
                          <div>
                            <p className="text-sm font-medium text-foreground">{tx.profile?.display_name || 'Unknown'}</p>
                            <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleString()}</p>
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
                        <Button size="sm" disabled={processing === tx.id} onClick={() => handleTransaction(tx.id, 'approved')} className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs">
                          <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" disabled={processing === tx.id} onClick={() => handleTransaction(tx.id, 'rejected')} className="flex-1 text-xs">
                          <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass rounded-2xl p-8 text-center">
                  <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No pending transactions</p>
                </div>
              )}
            </TabsContent>

            {/* USERS TAB - God Mode */}
            <TabsContent value="users">
              {viewingUser && viewedUser ? (
                <div className="space-y-4">
                  <Button variant="ghost" size="sm" onClick={() => setViewingUser(null)} className="text-xs text-muted-foreground">
                    ← Back to all users
                  </Button>
                  <div className="glass rounded-2xl p-6 border border-primary/30">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-3xl">{viewedUser.avatar_emoji}</span>
                      <div>
                        <p className="font-display text-lg font-bold text-foreground">{viewedUser.display_name}</p>
                        <p className="text-[10px] text-muted-foreground">Joined {new Date(viewedUser.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="ml-auto text-right">
                        <p className="font-display text-lg font-bold text-primary">{formatSD(viewedUser.balance)}</p>
                        <p className="text-[10px] text-muted-foreground uppercase">Balance</p>
                      </div>
                    </div>

                    {/* Quick balance edit */}
                    <div className="flex gap-2 mb-4">
                      <Input
                        type="number"
                        placeholder="Set new balance..."
                        value={editingBalance === viewedUser.user_id ? newBalance : ''}
                        onChange={e => { setEditingBalance(viewedUser.user_id); setNewBalance(e.target.value); }}
                        className="bg-secondary border-border text-xs"
                      />
                      <Button
                        size="sm"
                        disabled={!newBalance || processing === viewedUser.user_id}
                        onClick={() => handleSetBalance(viewedUser.user_id)}
                        className="bg-primary text-primary-foreground text-xs"
                      >
                        <Save className="w-3.5 h-3.5 mr-1" /> Set
                      </Button>
                    </div>

                    {/* User's pools */}
                    {userPools.length > 0 && (
                      <div className="mb-4">
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">Pools ({userPools.length})</h3>
                        <div className="space-y-2">
                          {userPools.map((m: any) => (
                            <div key={m.id} className="flex items-center justify-between bg-secondary/30 rounded-lg px-3 py-2">
                              <div>
                                <p className="text-xs font-medium text-foreground">{m.pools?.name || 'Unknown'}</p>
                                <p className="text-[10px] text-muted-foreground">Buy-in: {formatSD(m.buy_in)} · {m.pools?.status}</p>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={processing === m.id}
                                onClick={() => handleRemoveMember(m.id)}
                                className="text-destructive hover:bg-destructive/10 text-xs"
                              >
                                <UserMinus className="w-3.5 h-3.5 mr-1" /> Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* User's transactions */}
                    {userTxs.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">Recent Transactions</h3>
                        <div className="space-y-1">
                          {userTxs.map((tx: any) => (
                            <div key={tx.id} className="flex items-center justify-between bg-secondary/30 rounded-lg px-3 py-2">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase ${
                                  tx.status === 'approved' ? 'bg-green-500/20 text-green-500' :
                                  tx.status === 'rejected' ? 'bg-destructive/20 text-destructive' :
                                  'bg-yellow-500/20 text-yellow-500'
                                }`}>{tx.status}</span>
                                <p className="text-xs text-muted-foreground">{tx.type}</p>
                              </div>
                              <p className={`text-xs font-bold ${tx.type === 'deposit' ? 'text-green-500' : 'text-orange-500'}`}>
                                {tx.type === 'deposit' ? '+' : '-'}{formatSD(tx.amount)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {allUsers.map(u => (
                    <div key={u.user_id} className="glass rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-lg">{u.avatar_emoji}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{u.display_name}</p>
                          <p className="text-[10px] text-muted-foreground">Joined {new Date(u.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {editingBalance === u.user_id ? (
                          <div className="flex items-center gap-1">
                            <Input
                              type="number"
                              value={newBalance}
                              onChange={e => setNewBalance(e.target.value)}
                              className="w-24 h-7 bg-secondary border-border text-xs"
                              autoFocus
                            />
                            <Button size="sm" className="h-7 px-2 text-xs" disabled={processing === u.user_id} onClick={() => handleSetBalance(u.user_id)}>
                              <Save className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { setEditingBalance(null); setNewBalance(''); }}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <span className="text-xs font-bold text-primary">{formatSD(u.balance)}</span>
                            <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => { setEditingBalance(u.user_id); setNewBalance(String(u.balance)); }}>
                              <Edit3 className="w-3 h-3 text-muted-foreground" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => viewUserDetails(u.user_id)}>
                              <Eye className="w-3 h-3 text-muted-foreground" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {allUsers.length === 0 && (
                    <div className="glass rounded-2xl p-8 text-center">
                      <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No users yet</p>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* POOLS TAB - Full control */}
            <TabsContent value="pools">
              {openPools.length > 0 && (
                <div className="glass rounded-2xl p-6 mb-4">
                  <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
                    Available Spots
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

              <div className="space-y-2">
                {pools.map(pool => (
                  <div key={pool.id} className="glass rounded-xl p-4">
                    {editingPool === pool.id ? (
                      <div className="space-y-2">
                        <Input
                          value={poolEdits[pool.id]?.name ?? pool.name}
                          onChange={e => setPoolEdits(prev => ({ ...prev, [pool.id]: { ...prev[pool.id], name: e.target.value } }))}
                          className="bg-secondary border-border text-xs"
                          placeholder="Pool name"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={poolEdits[pool.id]?.status ?? pool.status}
                            onChange={e => setPoolEdits(prev => ({ ...prev, [pool.id]: { ...prev[pool.id], status: e.target.value } }))}
                            className="bg-secondary border border-border rounded-md text-xs px-3 py-2 text-foreground"
                          >
                            <option value="open">Open</option>
                            <option value="active">Active</option>
                            <option value="completed">Completed</option>
                          </select>
                          <Input
                            type="number"
                            value={poolEdits[pool.id]?.winnings ?? pool.winnings}
                            onChange={e => setPoolEdits(prev => ({ ...prev, [pool.id]: { ...prev[pool.id], winnings: e.target.value } }))}
                            className="bg-secondary border-border text-xs"
                            placeholder="Winnings"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" disabled={processing === pool.id} onClick={() => handleUpdatePool(pool.id)} className="flex-1 text-xs bg-primary text-primary-foreground">
                            <Save className="w-3.5 h-3.5 mr-1" /> Save
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => { setEditingPool(null); }} className="text-xs">
                            <X className="w-3.5 h-3.5 mr-1" /> Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <Link to={`/pool/${pool.id}`} className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{pool.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {pool.members.length}/{pool.max_players} players · {formatSDShort(pool.total_pot)} pot · {pool.status}
                          </p>
                        </Link>
                        <div className="flex gap-1 shrink-0 ml-2">
                          <Button size="sm" variant="ghost" onClick={() => setEditingPool(pool.id)} className="h-7 px-2">
                            <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => deletePool(pool.id)} className="h-7 px-2 text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {pools.length === 0 && (
                  <div className="glass rounded-2xl p-8 text-center">
                    <p className="text-sm text-muted-foreground">No pools yet</p>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* AGENTS TAB */}
            <TabsContent value="agents">
              {/* Add Agent Form */}
              <div className="glass rounded-xl p-4 mb-4 border border-primary/20">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-2">Add New Agent</h3>
                <div className="flex gap-2">
                  <Input
                    placeholder="Agent name..."
                    value={newAgentName}
                    onChange={e => setNewAgentName(e.target.value)}
                    className="bg-secondary border-border text-xs"
                    onKeyDown={e => e.key === 'Enter' && handleAddAgent()}
                  />
                  <Button size="sm" disabled={processing === 'add-agent' || !newAgentName.trim()} onClick={handleAddAgent} className="text-xs bg-primary text-primary-foreground shrink-0">
                    + Add
                  </Button>
                </div>
              </div>

              {agentRequests.length > 0 ? (
                <div className="space-y-3">
                  {agentRequests.map(agent => (
                    <div key={agent.id} className="glass rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{agent.profile?.avatar_emoji || '🎰'}</span>
                          <div>
                            <p className="text-sm font-medium text-foreground">{agent.name}</p>
                            <p className="text-[10px] text-muted-foreground">
                              By {agent.profile?.display_name || 'Unknown'} · {new Date(agent.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-semibold px-2 py-1 rounded-full uppercase ${
                            agent.status === 'pending' ? 'bg-primary/20 text-primary' :
                            agent.status === 'approved' ? 'bg-green-500/20 text-green-500' :
                            'bg-destructive/20 text-destructive'
                          }`}>{agent.status}</span>
                          <Button size="sm" variant="ghost" disabled={processing === agent.id} onClick={() => handleDeleteAgent(agent.id)} className="h-7 px-2 text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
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
                            <Button size="sm" disabled={processing === agent.id} onClick={() => handleAgentRequest(agent.id, 'approved')} className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs">
                              <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="destructive" disabled={processing === agent.id} onClick={() => handleAgentRequest(agent.id, 'rejected')} className="flex-1 text-xs">
                              <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass rounded-2xl p-8 text-center">
                  <ShieldCheck className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No agent requests</p>
                </div>
              )}
            </TabsContent>

            {/* SCREENSHOTS TAB */}
            <TabsContent value="screenshots">
              {screenshots.length > 0 ? (
                <div className="space-y-3">
                  {screenshots.map(ss => (
                    <div key={ss.id} className="glass rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-sm font-medium text-foreground">{ss.pool_name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            By {ss.uploader_name} · {new Date(ss.created_at).toLocaleString()}
                          </p>
                        </div>
                        <span className={`text-[10px] font-semibold px-2 py-1 rounded-full uppercase ${
                          ss.type === 'start' ? 'bg-primary/20 text-primary' : 'bg-green-500/20 text-green-500'
                        }`}>{ss.type}</span>
                      </div>
                      <a href={ss.image_url} target="_blank" rel="noopener noreferrer">
                        <img
                          src={ss.image_url}
                          alt={`${ss.type} screenshot`}
                          className="w-full rounded-lg border border-border max-h-64 object-contain bg-secondary"
                        />
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="glass rounded-2xl p-8 text-center">
                  <Camera className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No screenshots yet</p>
                </div>
              )}
            </TabsContent>

            {/* SHADOW BAN TAB */}
            <TabsContent value="bans">
              <div className="space-y-2">
                {allUsers.map(u => (
                  <div key={u.user_id} className="glass rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-lg">{u.avatar_emoji}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{u.display_name}</p>
                        <p className="text-[10px] text-muted-foreground">{formatSD(u.balance)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {u.is_shadow_banned && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-destructive/20 text-destructive uppercase">banned</span>
                      )}
                      <Switch
                        checked={!!u.is_shadow_banned}
                        disabled={processing === u.user_id}
                        onCheckedChange={(checked) => handleToggleShadowBan(u.user_id, checked)}
                      />
                    </div>
                  </div>
                ))}
                {allUsers.length === 0 && (
                  <div className="glass rounded-2xl p-8 text-center">
                    <Ban className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No users yet</p>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ACTIVITY LOG TAB */}
            <TabsContent value="activity">
              {/* Totals */}
              {(() => {
                const totalIn = activityLog
                  .filter(a => a.action === 'deposit_approved')
                  .reduce((s, a) => s + (Number(a.details?.amount) || 0), 0);
                const totalOut = activityLog
                  .filter(a => a.action === 'withdrawal_approved')
                  .reduce((s, a) => s + (Number(a.details?.amount) || 0), 0);
                return (
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="glass rounded-xl p-4 text-center border border-green-500/20">
                      <ArrowDownCircle className="w-4 h-4 text-green-500 mx-auto mb-1" />
                      <p className="font-display text-lg font-bold text-green-500">{formatSD(totalIn)}</p>
                      <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Total $ In</p>
                    </div>
                    <div className="glass rounded-xl p-4 text-center border border-orange-500/20">
                      <ArrowUpCircle className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                      <p className="font-display text-lg font-bold text-orange-500">{formatSD(totalOut)}</p>
                      <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Total $ Out</p>
                    </div>
                  </div>
                );
              })()}

              {activityLog.length > 0 ? (
                <div className="space-y-2">
                  {activityLog.map(entry => {
                    const actionLabels: Record<string, { label: string; emoji: string }> = {
                      balance_change: { label: 'Balance Change', emoji: '💰' },
                      shadow_ban: { label: 'Shadow Banned', emoji: '🚫' },
                      shadow_unban: { label: 'Unbanned', emoji: '✅' },
                      remove_member: { label: 'Removed Member', emoji: '👤' },
                      deposit_approved: { label: 'Deposit Approved', emoji: '💵' },
                      deposit_rejected: { label: 'Deposit Rejected', emoji: '❌' },
                      withdrawal_approved: { label: 'Withdrawal Approved', emoji: '💸' },
                      withdrawal_rejected: { label: 'Withdrawal Rejected', emoji: '🚫' },
                    };
                    const info = actionLabels[entry.action] || { label: entry.action, emoji: '📝' };
                    return (
                      <div key={entry.id} className="glass rounded-xl p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-base">{info.emoji}</span>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-foreground">{info.label}</p>
                              {entry.target_name && (
                                <p className="text-[10px] text-muted-foreground">Target: <span className="text-foreground">{entry.target_name}</span></p>
                              )}
                              {entry.details?.old_balance !== undefined && (
                                <p className="text-[10px] text-muted-foreground">
                                  {formatSD(entry.details.old_balance)} → {formatSD(entry.details.new_balance)}
                                </p>
                              )}
                              {entry.details?.amount !== undefined && (
                                <p className="text-[10px] text-muted-foreground">Amount: {formatSD(entry.details.amount)}</p>
                              )}
                              {entry.details?.refund !== undefined && (
                                <p className="text-[10px] text-muted-foreground">Refund: {formatSD(entry.details.refund)}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-[10px] text-muted-foreground">{entry.admin_name}</p>
                            <p className="text-[9px] text-muted-foreground">{new Date(entry.created_at).toLocaleString()}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="glass rounded-2xl p-8 text-center">
                  <ScrollText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No activity logged yet</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
}
