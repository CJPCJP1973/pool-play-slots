import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { formatSD, CURRENCY_SYMBOL, CURRENCY_NAME } from '@/lib/currency';
import { Wallet as WalletIcon, ArrowDownCircle, ArrowUpCircle, Clock, CheckCircle, XCircle } from 'lucide-react';
import PageSEO from '@/components/PageSEO';

interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  cash_app_reference: string | null;
  admin_notes: string | null;
  created_at: string;
}

export default function WalletPage() {
  const { user, profile, loading } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositRef, setDepositRef] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw'>('deposit');

  useEffect(() => {
    if (!user) return;
    fetchTransactions();

    const channel = supabase
      .channel('wallet-transactions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${user.id}` }, () => {
        fetchTransactions();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  async function fetchTransactions() {
    if (!user) return;
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (data) setTransactions(data as Transaction[]);
  }

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(depositAmount);
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return; }
    if (!depositRef.trim()) { toast.error('Enter your Cash App reference/name'); return; }

    setSubmitting(true);
    const { error } = await supabase.from('transactions').insert({
      user_id: user!.id,
      type: 'deposit' as const,
      amount,
      cash_app_reference: depositRef.trim(),
    });
    if (error) { toast.error(error.message); }
    else {
      toast.success('Deposit request submitted! Send payment to $fishkillerzstaking on Cash App.');
      setDepositAmount('');
      setDepositRef('');
      fetchTransactions();
    }
    setSubmitting(false);
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) { toast.error('Enter a valid amount'); return; }
    if (profile && amount > profile.balance) { toast.error('Insufficient balance'); return; }

    setSubmitting(true);
    const { error } = await supabase.from('transactions').insert({
      user_id: user!.id,
      type: 'withdrawal' as const,
      amount,
    });
    if (error) { toast.error(error.message); }
    else {
      toast.success('Withdrawal request submitted! Admin will review shortly.');
      setWithdrawAmount('');
      fetchTransactions();
    }
    setSubmitting(false);
  };

  if (loading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  const pendingDeposits = transactions.filter(t => t.type === 'deposit' && t.status === 'pending');
  const pendingWithdrawals = transactions.filter(t => t.type === 'withdrawal' && t.status === 'pending');

  const statusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="w-3.5 h-3.5 text-yellow-500" />;
      case 'approved': return <CheckCircle className="w-3.5 h-3.5 text-green-500" />;
      case 'rejected': return <XCircle className="w-3.5 h-3.5 text-destructive" />;
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <PageSEO title="Wallet - Slotz Poolz" description="Manage your SlotzDollarz wallet. Deposit funds via Cash App and request withdrawals securely." />
      <div className="container max-w-lg mx-auto">
        <h1 className="sr-only">Wallet</h1>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Balance Card */}
          <div className="glass rounded-2xl p-6 mb-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center mx-auto mb-3">
              <WalletIcon className="w-7 h-7 text-primary" />
            </div>
            <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">{CURRENCY_NAME} Balance</p>
            <p className="font-display text-3xl font-bold text-gradient-gold">{formatSD(profile?.balance ?? 0)}</p>
            <div className="flex justify-center gap-4 mt-2 text-[10px] text-muted-foreground">
              {pendingDeposits.length > 0 && <span className="text-yellow-500">{pendingDeposits.length} pending deposit(s)</span>}
              {pendingWithdrawals.length > 0 && <span className="text-yellow-500">{pendingWithdrawals.length} pending withdrawal(s)</span>}
            </div>
          </div>

          {/* Profile Info */}
          <div className="glass rounded-2xl p-4 mb-6 flex items-center gap-3">
            <span className="text-3xl">{profile?.avatar_emoji || '🎰'}</span>
            <div>
              <p className="font-medium text-sm text-foreground">{profile?.display_name}</p>
              <p className="text-[10px] text-muted-foreground">{user.email}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            {(['deposit', 'withdraw'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 rounded-xl text-xs font-display font-semibold uppercase tracking-wider transition-all ${
                  activeTab === tab
                    ? 'bg-primary/20 text-primary border border-primary/30'
                    : 'bg-secondary/30 text-muted-foreground hover:text-foreground border border-transparent'
                }`}
              >
                {tab === 'deposit' ? '💰 Deposit' : '💸 Withdraw'}
              </button>
            ))}
          </div>

          {/* Deposit Form */}
          {activeTab === 'deposit' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-6 mb-6">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                Deposit {CURRENCY_NAME}
              </h2>
              <div className="bg-primary/10 border border-primary/20 rounded-xl p-3 mb-4">
                <p className="text-xs text-primary font-medium">Send payment via Cash App to:</p>
                <p className="font-display text-lg font-bold text-gradient-gold mt-1">$fishkillerzstaking</p>
                <p className="text-[10px] text-muted-foreground mt-1">1 {CURRENCY_SYMBOL} = $1 USD</p>
              </div>
              <form onSubmit={handleDeposit} className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Amount ({CURRENCY_SYMBOL})</label>
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    value={depositAmount}
                    onChange={e => setDepositAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="bg-secondary border-border mt-1"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Your Cash App Name / Reference</label>
                  <Input
                    value={depositRef}
                    onChange={e => setDepositRef(e.target.value)}
                    placeholder="$yourcashapp"
                    className="bg-secondary border-border mt-1"
                    required
                  />
                </div>
                <Button type="submit" disabled={submitting} className="w-full bg-primary text-primary-foreground hover:bg-gold-glow glow-gold font-display tracking-wider">
                  {submitting ? 'Submitting...' : 'REQUEST DEPOSIT'}
                </Button>
              </form>
            </motion.div>
          )}

          {/* Withdraw Form */}
          {activeTab === 'withdraw' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-6 mb-6">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
                Withdraw {CURRENCY_NAME}
              </h2>
              <p className="text-[10px] text-muted-foreground mb-3">
                Withdrawals require admin approval. Funds will be sent to your Cash App.
              </p>
              <form onSubmit={handleWithdraw} className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Amount ({CURRENCY_SYMBOL})</label>
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    max={profile?.balance ?? 0}
                    value={withdrawAmount}
                    onChange={e => setWithdrawAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="bg-secondary border-border mt-1"
                    required
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">Available: {formatSD(profile?.balance ?? 0)}</p>
                </div>
                <Button type="submit" disabled={submitting} className="w-full bg-primary text-primary-foreground hover:bg-gold-glow glow-gold font-display tracking-wider">
                  {submitting ? 'Submitting...' : 'REQUEST WITHDRAWAL'}
                </Button>
              </form>
            </motion.div>
          )}

          {/* Transaction History */}
          <div className="glass rounded-2xl p-6">
            <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
              Transaction History
            </h2>
            <div className="space-y-2">
              {transactions.map(tx => (
                <div key={tx.id} className="flex items-center gap-3 bg-secondary/30 rounded-lg px-3 py-2.5">
                  {tx.type === 'deposit'
                    ? <ArrowDownCircle className="w-4 h-4 text-green-500 shrink-0" />
                    : <ArrowUpCircle className="w-4 h-4 text-orange-500 shrink-0" />
                  }
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground capitalize">{tx.type}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(tx.created_at).toLocaleDateString()}
                      {tx.cash_app_reference && ` · ${tx.cash_app_reference}`}
                    </p>
                    {tx.admin_notes && <p className="text-[10px] text-muted-foreground italic">Note: {tx.admin_notes}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-xs font-bold ${tx.type === 'deposit' ? 'text-green-500' : 'text-orange-500'}`}>
                      {tx.type === 'deposit' ? '+' : '-'}{formatSD(tx.amount)}
                    </p>
                    <div className="flex items-center gap-1 justify-end">
                      {statusIcon(tx.status)}
                      <span className="text-[9px] text-muted-foreground capitalize">{tx.status}</span>
                    </div>
                  </div>
                </div>
              ))}
              {transactions.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-6">No transactions yet</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
