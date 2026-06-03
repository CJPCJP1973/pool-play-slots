import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatSD } from '@/lib/currency';
import PageSEO from '@/components/PageSEO';

const EMOJI_OPTIONS = [
  '🎰', '🃏', '🎲', '🎯', '💎', '🔥', '⚡', '🌟',
  '👑', '🦁', '🐉', '🦅', '🎩', '💰', '🏆', '🍀',
  '🐺', '🦊', '🐻', '🦈', '🎪', '🚀', '💫', '🌈',
];

export default function Profile() {
  const { user, profile, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🎰');
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ poolsJoined: 0, poolsCreated: 0 });

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [user, loading, navigate]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setSelectedEmoji(profile.avatar_emoji);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('pool_members').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('pools').select('id', { count: 'exact', head: true }).eq('creator_id', user.id),
    ]).then(([members, pools]) => {
      setStats({ poolsJoined: members.count ?? 0, poolsCreated: pools.count ?? 0 });
    });
  }, [user]);

  const handleSave = async () => {
    if (!user || !displayName.trim()) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim(), avatar_emoji: selectedEmoji })
      .eq('user_id', user.id);
    setSaving(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Profile updated! ✨' });
      // Refresh profile in auth context
      window.location.reload();
    }
  };

  if (loading || !profile) return null;

  return (
    <div className="min-h-screen pt-20 pb-10 px-4">
      <PageSEO title="Profile - Slotz Poolz" description="Update your display name and avatar emoji on Slotz Poolz. View your pool stats." />
      <div className="container max-w-lg mx-auto space-y-6">
        <h1 className="sr-only">Your Profile</h1>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="glass border-border">
            <CardHeader className="text-center">
              <div className="text-6xl mx-auto mb-2">{selectedEmoji}</div>
              <CardTitle className="text-gradient-gold text-xl">Your Profile</CardTitle>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Display Name</label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your display name"
                  maxLength={20}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Avatar Emoji</label>
                <div className="grid grid-cols-8 gap-2">
                  {EMOJI_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => setSelectedEmoji(emoji)}
                      className={`text-2xl p-1.5 rounded-lg transition-all ${
                        selectedEmoji === emoji
                          ? 'bg-primary/20 ring-2 ring-primary scale-110'
                          : 'hover:bg-muted'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <Button onClick={handleSave} disabled={saving || !displayName.trim()} className="w-full">
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="glass border-border">
            <CardContent className="pt-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-gradient-gold">{formatSD(profile.balance)}</div>
                  <div className="text-xs text-muted-foreground">Balance</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-foreground">{stats.poolsJoined}</div>
                  <div className="text-xs text-muted-foreground">Pools Joined</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-foreground">{stats.poolsCreated}</div>
                  <div className="text-xs text-muted-foreground">Pools Created</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
