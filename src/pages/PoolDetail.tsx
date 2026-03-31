import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePool } from '@/lib/pool-store';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import SlotMachine from '@/components/SlotMachine';
import SpotsPieChart from '@/components/SpotsPieChart';
import { Users, DollarSign, Trophy, ArrowLeft, UserPlus } from 'lucide-react';
import { formatSD, formatSDShort } from '@/lib/currency';

export default function PoolDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pools, joinPool, startSession, endSession } = usePool();
  const pool = pools.find(p => p.id === id);

  const [joinName, setJoinName] = useState('');
  const [showJoin, setShowJoin] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [sessionBalance, setSessionBalance] = useState(0);
  const [spinCount, setSpinCount] = useState(0);
  const [lastResult, setLastResult] = useState<string | null>(null);

  if (!pool) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">Pool not found</p>
        <Button variant="outline" onClick={() => navigate('/')}>Back to Pools</Button>
      </div>
    );
  }

  const handleJoin = () => {
    if (!joinName.trim()) return;
    joinPool(pool.id, joinName.trim());
    setJoinName('');
    setShowJoin(false);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setLastResult(null);
  };

  const handleSpinResult = (symbols: string[], win: boolean, multiplier: number) => {
    setIsSpinning(false);
    setSpinCount(prev => prev + 1);
    const betAmount = pool.totalPot * 0.05;
    if (win) {
      const winAmount = betAmount * multiplier;
      setSessionBalance(prev => prev + winAmount);
      setLastResult(`🎉 WIN +${formatSD(winAmount)}`);
    } else {
      setSessionBalance(prev => prev - betAmount);
      setLastResult(`💨 No luck (-${formatSD(betAmount)})`);
    }
  };

  const handleEndSession = () => {
    const finalWinnings = pool.totalPot + sessionBalance;
    endSession(pool.id, Math.max(0, finalWinnings));
  };

  const profit = pool.winnings - pool.totalPot;
  const perPlayer = pool.members.length > 0 ? pool.winnings / pool.members.length : 0;

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <div className="container max-w-2xl mx-auto">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Pools
        </button>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          {/* Header */}
          <div className="glass rounded-2xl p-6 mb-4">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="font-display text-xl font-bold text-gradient-gold tracking-wider">
                  {pool.name}
                </h1>
                <p className="text-xs text-muted-foreground mt-1">Created by {pool.creator}</p>
              </div>
              <span className={`text-[10px] font-semibold px-3 py-1.5 rounded-full uppercase tracking-wider ${
                pool.status === 'open' ? 'bg-win/20 text-win' :
                pool.status === 'active' ? 'bg-primary/20 text-primary' :
                'bg-muted text-muted-foreground'
              }`}>
                {pool.status === 'open' ? 'Open' : pool.status === 'active' ? 'In Session' : 'Completed'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-secondary/50 rounded-xl p-3 text-center">
                <DollarSign className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-foreground">{formatSDShort(pool.buyIn)}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Buy-in</p>
              </div>
              <div className="bg-secondary/50 rounded-xl p-3 text-center">
                <Users className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-foreground">{pool.members.length}/{pool.maxPlayers}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Players</p>
              </div>
              <div className="bg-secondary/50 rounded-xl p-3 text-center">
                <Trophy className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-foreground">{formatSDShort(pool.totalPot)}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Total Pot</p>
              </div>
            </div>

            {/* Spots Pie Chart */}
            {pool.status === 'open' && pool.members.length < pool.maxPlayers && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider text-center mb-2">Available Spots</p>
                <SpotsPieChart pool={pool} />
              </div>
            )}
          </div>

          {/* Members */}
          <div className="glass rounded-2xl p-6 mb-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                Pool Members
              </h2>
              {pool.status === 'open' && pool.members.length < pool.maxPlayers && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowJoin(!showJoin)}
                  className="text-xs border-primary/30 text-primary hover:bg-primary/10"
                >
                  <UserPlus className="w-3 h-3 mr-1" /> Join
                </Button>
              )}
            </div>

            <AnimatePresence>
              {showJoin && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-4"
                >
                  <div className="flex gap-2">
                    <Input
                      value={joinName}
                      onChange={e => setJoinName(e.target.value)}
                      placeholder="Your name"
                      className="bg-secondary border-border"
                      onKeyDown={e => e.key === 'Enter' && handleJoin()}
                    />
                    <Button onClick={handleJoin} className="bg-primary text-primary-foreground shrink-0">
                      Join {formatSDShort(pool.buyIn)}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-2">
              {pool.members.map((member, i) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between bg-secondary/30 rounded-lg px-4 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{member.avatar}</span>
                    <span className="text-sm font-medium text-foreground">{member.name}</span>
                    {member.name === pool.creator && (
                      <span className="text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full uppercase font-semibold">
                        Host
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground">{formatSDShort(member.buyIn)}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Slot Machine - Active Session */}
          {pool.status === 'active' && (
            <div className="glass rounded-2xl p-6 mb-4">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4 text-center">
                Session Active
              </h2>

              <SlotMachine isSpinning={isSpinning} onResult={handleSpinResult} />

              <div className="mt-4 text-center space-y-3">
                {lastResult && (
                  <motion.p
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`text-sm font-semibold ${lastResult.includes('WIN') ? 'text-win' : 'text-muted-foreground'}`}
                  >
                    {lastResult}
                  </motion.p>
                )}

                <p className={`text-lg font-display font-bold ${sessionBalance >= 0 ? 'text-win' : 'text-loss'}`}>
                  Session: {sessionBalance >= 0 ? '+' : ''}${sessionBalance.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">Spins: {spinCount}</p>

                <div className="flex gap-3 justify-center pt-2">
                  <Button
                    onClick={handleSpin}
                    disabled={isSpinning}
                    className="font-display tracking-wider bg-primary text-primary-foreground hover:bg-gold-glow glow-gold px-8"
                  >
                    {isSpinning ? 'SPINNING...' : 'SPIN 🎰'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleEndSession}
                    className="border-destructive/30 text-destructive hover:bg-destructive/10"
                  >
                    End Session
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Start Session */}
          {pool.status === 'open' && pool.members.length >= 2 && (
            <div className="text-center">
              <Button
                onClick={() => startSession(pool.id)}
                className="font-display tracking-wider bg-primary text-primary-foreground hover:bg-gold-glow glow-gold px-10 h-12"
              >
                START SESSION 🚀
              </Button>
            </div>
          )}

          {/* Completed Summary */}
          {pool.status === 'completed' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`glass rounded-2xl p-6 border ${profit >= 0 ? 'border-win/30' : 'border-destructive/30'}`}
            >
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4 text-center">
                Session Results
              </h2>

              <div className="text-center space-y-2">
                <p className="text-3xl font-display font-bold">
                  <span className={profit >= 0 ? 'text-win' : 'text-loss'}>
                    {profit >= 0 ? '+' : ''}${profit.toFixed(2)}
                  </span>
                </p>
                <p className="text-muted-foreground text-sm">Total Winnings: ${pool.winnings.toFixed(2)}</p>

                <div className="pt-4 border-t border-border mt-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Split Per Player</p>
                  {pool.members.map(member => (
                    <div key={member.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <span>{member.avatar}</span>
                        <span className="text-sm text-foreground">{member.name}</span>
                      </div>
                      <span className={`text-sm font-semibold ${perPlayer - member.buyIn >= 0 ? 'text-win' : 'text-loss'}`}>
                        ${perPlayer.toFixed(2)}
                        <span className="text-xs ml-1">
                          ({perPlayer - member.buyIn >= 0 ? '+' : ''}{(perPlayer - member.buyIn).toFixed(2)})
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
