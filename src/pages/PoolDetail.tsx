import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePool } from '@/lib/pool-store';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import SlotMachine from '@/components/SlotMachine';
import SpotsPieChart from '@/components/SpotsPieChart';
import { Users, DollarSign, Trophy, ArrowLeft, ShieldCheck, Globe, Camera, ImageIcon, FileText, Edit3, Save, X } from 'lucide-react';
import { formatSD, formatSDShort } from '@/lib/currency';
import { toast } from 'sonner';
import PageSEO from '@/components/PageSEO';

export default function PoolDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pools, joinPool, startSession, endSession, updateDescription } = usePool();
  const { user, profile } = useAuth();
  const pool = pools.find(p => p.id === id);

  const [isSpinning, setIsSpinning] = useState(false);
  const [sessionBalance, setSessionBalance] = useState(0);
  const [spinCount, setSpinCount] = useState(0);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [screenshots, setScreenshots] = useState<{ type: string; image_url: string; signed_url: string; created_at: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const startFileRef = useRef<HTMLInputElement>(null);
  const endFileRef = useRef<HTMLInputElement>(null);
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');
  const [savingDesc, setSavingDesc] = useState(false);

  useEffect(() => {
    if (!id) return;
    async function loadScreenshots() {
      const { data } = await supabase
        .from('session_screenshots')
        .select('type, image_url, created_at')
        .eq('pool_id', id)
        .order('created_at', { ascending: true }) as { data: any[] | null };
      if (!data) return;
      // Resolve each stored value (path or legacy public URL) to a fresh signed URL
      const resolved = await Promise.all(data.map(async (s: any) => {
        const marker = '/screenshots/';
        const idx = s.image_url.indexOf(marker);
        const path = idx >= 0 ? s.image_url.slice(idx + marker.length) : s.image_url;
        const { data: signed } = await supabase.storage.from('screenshots').createSignedUrl(path, 3600);
        return { ...s, signed_url: signed?.signedUrl ?? '' };
      }));
      setScreenshots(resolved);
    }
    loadScreenshots();

    const channel = supabase
      .channel(`screenshots-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'session_screenshots', filter: `pool_id=eq.${id}` }, () => loadScreenshots())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  const uploadScreenshot = async (file: File, type: 'start' | 'end') => {
    if (!user || !id) return;
    setUploading(true);
    const filePath = `${user.id}/${id}-${type}-${Date.now()}.${file.name.split('.').pop()}`;
    const { error: uploadError } = await supabase.storage.from('screenshots').upload(filePath, file);
    if (uploadError) {
      toast.error('Upload failed: ' + uploadError.message);
      setUploading(false);
      return;
    }
    // Store the storage path; signed URLs are generated on read
    await supabase.from('session_screenshots').insert({
      pool_id: id,
      uploaded_by: user.id,
      type,
      image_url: filePath,
    } as any);
    toast.success(`${type === 'start' ? 'Start' : 'End'} screenshot uploaded!`);
    setUploading(false);
  };

  if (!pool) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">Pool not found</p>
        <Button variant="outline" onClick={() => navigate('/')}>Back to Pools</Button>
      </div>
    );
  }

  const isMember = user && pool.members.some(m => m.user_id === user.id);
  const canJoin = user && pool.status === 'open' && !isMember && pool.members.length < pool.max_players;
  const isCreator = user && pool.creator_id === user.id;

  const handleJoin = async () => {
    if (!profile || profile.balance < pool.buy_in) {
      navigate('/wallet');
      return;
    }
    await joinPool(pool.id);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setLastResult(null);
  };

  const handleSpinResult = (symbols: string[], win: boolean, multiplier: number) => {
    setIsSpinning(false);
    setSpinCount(prev => prev + 1);
    const betAmount = pool.total_pot * 0.05;
    if (win) {
      const winAmount = betAmount * multiplier;
      setSessionBalance(prev => prev + winAmount);
      setLastResult(`🎉 WIN +${formatSD(winAmount)}`);
    } else {
      setSessionBalance(prev => prev - betAmount);
      setLastResult(`💨 No luck (-${formatSD(betAmount)})`);
    }
  };

  const handleEndSession = async () => {
    const finalWinnings = pool.total_pot + sessionBalance;
    await endSession(pool.id, Math.max(0, finalWinnings));
  };

  const profit = pool.winnings - pool.total_pot;
  const perPlayer = pool.members.length > 0 ? pool.winnings / pool.members.length : 0;

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <PageSEO title="Pool Details - Slotz Poolz" description="View pool details, join active sessions, track spins, and see winnings split among players." />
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
                <p className="text-xs text-muted-foreground mt-1">Created by {pool.creator_name}</p>
                {((pool as any).agent || (pool as any).provider) && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(pool as any).agent && (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-primary/15 text-primary px-2 py-0.5 rounded-full">
                        <ShieldCheck className="w-3 h-3" /> {(pool as any).agent}
                      </span>
                    )}
                    {(pool as any).provider && (
                      <span className="inline-flex items-center gap-1 text-[10px] bg-accent/15 text-accent-foreground px-2 py-0.5 rounded-full">
                        <Globe className="w-3 h-3" /> {(pool as any).provider}
                      </span>
                    )}
                  </div>
                )}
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
              <div className="bg-primary/10 border border-primary/30 rounded-xl p-3 text-center">
                <DollarSign className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-primary">{formatSDShort(pool.buy_in)}</p>
                <p className="text-[10px] text-primary/80 uppercase font-semibold">Share</p>
              </div>
              <div className="bg-secondary/50 rounded-xl p-3 text-center">
                <Users className="w-4 h-4 text-primary mx-auto mb-1" />
                <p className="text-lg font-bold text-foreground">{pool.members.length}/{pool.max_players}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Players</p>
              </div>
              <div className="bg-secondary/30 rounded-xl p-3 text-center opacity-70">
                <Trophy className="w-3.5 h-3.5 text-muted-foreground mx-auto mb-1" />
                <p className="text-sm font-semibold text-muted-foreground">{formatSDShort(pool.total_pot)}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Total Pot</p>
              </div>
            </div>

            {pool.status === 'open' && pool.members.length < pool.max_players && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider text-center mb-2">Available Spots</p>
                <SpotsPieChart pool={pool} />
              </div>
            )}
          </div>

          {/* Description */}
          {(() => {
            const isCreator = user?.id === pool.creator_id;
            const canEdit = isCreator && pool.status !== 'completed';
            const desc = pool.description?.trim();
            if (!desc && !canEdit) return null;
            const handleSave = async () => {
              setSavingDesc(true);
              try {
                await updateDescription(pool.id, descDraft);
                toast.success('Session details updated');
                setEditingDesc(false);
              } catch (e: any) {
                toast.error(e.message || 'Failed to update');
              } finally {
                setSavingDesc(false);
              }
            };
            return (
              <div className="glass rounded-2xl p-6 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-primary" />
                    Session Details
                  </h2>
                  {canEdit && !editingDesc && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => { setDescDraft(desc || ''); setEditingDesc(true); }}
                      className="h-7 text-[10px] text-muted-foreground hover:text-foreground"
                    >
                      <Edit3 className="w-3 h-3 mr-1" /> {desc ? 'Edit' : 'Add'}
                    </Button>
                  )}
                </div>
                {editingDesc ? (
                  <div className="space-y-2">
                    <Textarea
                      value={descDraft}
                      onChange={e => setDescDraft(e.target.value.slice(0, 500))}
                      placeholder="Bet amount per spin, target jackpot, rules, etc."
                      rows={4}
                      className="bg-secondary border-border focus:border-primary resize-none text-sm"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] text-muted-foreground">{descDraft.length}/500</p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" disabled={savingDesc} onClick={() => setEditingDesc(false)} className="h-7 text-xs">
                          <X className="w-3 h-3 mr-1" /> Cancel
                        </Button>
                        <Button size="sm" disabled={savingDesc} onClick={handleSave} className="h-7 text-xs bg-primary text-primary-foreground hover:bg-gold-glow">
                          <Save className="w-3 h-3 mr-1" /> Save
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{desc}</p>
                )}
              </div>
            );
          })()}

          {/* Members */}
          <div className="glass rounded-2xl p-6 mb-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                Pool Members
              </h2>
              {canJoin && (
                <Button
                  size="sm"
                  onClick={handleJoin}
                  className="text-xs bg-primary text-primary-foreground hover:bg-gold-glow"
                >
                  Join {formatSDShort(pool.buy_in)}
                </Button>
              )}
            </div>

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
                    <span className="text-xl">{member.avatar_emoji}</span>
                    <span className="text-sm font-medium text-foreground">{member.display_name}</span>
                    {member.user_id === pool.creator_id && (
                      <span className="text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full uppercase font-semibold">
                        Host
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground">{formatSDShort(member.buy_in)}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Slot Machine - Active Session */}
          {pool.status === 'active' && isMember && (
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
                  Session: {sessionBalance >= 0 ? '+' : ''}{formatSD(sessionBalance)}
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
                  {isCreator && (
                    <div className="flex flex-col items-center gap-2">
                      <input
                        type="file"
                        ref={endFileRef}
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadScreenshot(file, 'end');
                        }}
                      />
                      {screenshots.filter(s => s.type === 'end').length === 0 ? (
                        <Button
                          variant="outline"
                          disabled={uploading}
                          onClick={() => endFileRef.current?.click()}
                          className="border-primary/30 text-primary"
                        >
                          <Camera className="w-4 h-4 mr-2" />
                          {uploading ? 'Uploading...' : 'Upload End Screenshot'}
                        </Button>
                      ) : (
                        <>
                          <img src={screenshots.filter(s => s.type === 'end').slice(-1)[0]?.signed_url} alt="End screenshot" className="rounded-lg max-h-32 border border-border" />
                          <p className="text-[10px] text-green-500">✓ End screenshot uploaded</p>
                        </>
                      )}
                      <Button
                        variant="outline"
                        onClick={handleEndSession}
                        disabled={screenshots.filter(s => s.type === 'end').length === 0}
                        className="border-destructive/30 text-destructive hover:bg-destructive/10"
                      >
                        End Session
                      </Button>
                      {screenshots.filter(s => s.type === 'end').length === 0 && (
                        <p className="text-[10px] text-muted-foreground">Screenshot required to end session</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Start Session with Screenshot */}
          {pool.status === 'open' && isCreator && pool.members.length >= 2 && (
            <div className="glass rounded-2xl p-6 text-center space-y-4">
              <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                Start Session Verification
              </h2>
              <p className="text-xs text-muted-foreground">Upload a screenshot of your starting balance before beginning the session</p>

              <input
                type="file"
                ref={startFileRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadScreenshot(file, 'start');
                }}
              />

              {screenshots.filter(s => s.type === 'start').length > 0 ? (
                <div className="space-y-2">
                  {screenshots.filter(s => s.type === 'start').map((s, i) => (
                    <img key={i} src={s.signed_url} alt="Start screenshot" className="rounded-lg max-h-48 mx-auto border border-border" />
                  ))}
                  <p className="text-[10px] text-green-500">✓ Start screenshot verified</p>
                </div>
              ) : (
                <Button
                  variant="outline"
                  disabled={uploading}
                  onClick={() => startFileRef.current?.click()}
                  className="border-primary/30 text-primary"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  {uploading ? 'Uploading...' : 'Upload Start Screenshot'}
                </Button>
              )}

              <Button
                onClick={() => startSession(pool.id)}
                disabled={screenshots.filter(s => s.type === 'start').length === 0}
                className="font-display tracking-wider bg-primary text-primary-foreground hover:bg-gold-glow glow-gold px-10 h-12"
              >
                START SESSION 🚀
              </Button>
              {screenshots.filter(s => s.type === 'start').length === 0 && (
                <p className="text-[10px] text-muted-foreground">Screenshot required to start session</p>
              )}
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
                    {profit >= 0 ? '+' : ''}{formatSD(profit)}
                  </span>
                </p>
                <p className="text-muted-foreground text-sm">Total Winnings: {formatSD(pool.winnings)}</p>

                <div className="pt-4 border-t border-border mt-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Split Per Player</p>
                  {pool.members.map(member => (
                    <div key={member.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <span>{member.avatar_emoji}</span>
                        <span className="text-sm text-foreground">{member.display_name}</span>
                      </div>
                      <span className={`text-sm font-semibold ${perPlayer - member.buy_in >= 0 ? 'text-win' : 'text-loss'}`}>
                        {formatSD(perPlayer)}
                        <span className="text-xs ml-1">
                          ({perPlayer - member.buy_in >= 0 ? '+' : ''}{formatSD(perPlayer - member.buy_in)})
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Session Screenshots */}
          {screenshots.length > 0 && (
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <ImageIcon className="w-4 h-4 text-primary" />
                <h2 className="font-display text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                  Session Screenshots
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {screenshots.map((s, i) => (
                  <div key={i} className="space-y-1">
                    <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                      {s.type === 'start' ? '📸 Start' : '📸 End'}
                    </p>
                    <a href={s.signed_url} target="_blank" rel="noopener noreferrer">
                      <img src={s.signed_url} alt={`${s.type} screenshot`} className="rounded-lg border border-border w-full object-cover max-h-40 hover:opacity-80 transition-opacity" />
                    </a>
                    <p className="text-[9px] text-muted-foreground">{new Date(s.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
