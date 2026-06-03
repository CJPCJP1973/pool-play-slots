import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePool } from '@/lib/pool-store';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Users, Sparkles, ShieldCheck, Globe, FileText } from 'lucide-react';
import PageSEO from '@/components/PageSEO';

const VERIFIED_AGENTS = [
  'Select Agent...',
  'Agent KingSlots',
  'Agent LuckySpins',
  'Agent CashFlow',
  'Agent JackpotJoe',
  'Agent DiamondHands',
];

const ONLINE_PROVIDERS = [
  'Diamond Dragon',
  'Golden Dragon',
  'Fire Phoenix',
  'VBlink',
  'Riversweeps',
  'Orion Stars',
  'Game Vault',
  'Ultra Panda',
  'Juwa',
  'Fire Kirin',
];

export default function CreatePool() {
  const navigate = useNavigate();
  const { createPool } = usePool();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [buyIn, setBuyIn] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('');
  const [agent, setAgent] = useState('');
  const [provider, setProvider] = useState('');
  const [description, setDescription] = useState('');
  const [showRequestAgent, setShowRequestAgent] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [approvedAgents, setApprovedAgents] = useState<string[]>([]);

  useEffect(() => {
    async function loadApprovedAgents() {
      const { data } = await supabase
        .from('agent_requests')
        .select('name')
        .eq('status', 'approved') as { data: any[] | null };
      if (data) setApprovedAgents(data.map((a: any) => a.name));
    }
    loadApprovedAgents();
  }, []);

  const allAgents = [...VERIFIED_AGENTS, ...approvedAgents.filter(a => !VERIFIED_AGENTS.includes(a))];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !buyIn || !maxPlayers || !user) return;

    // If requesting a new agent, save to agent_requests table
    if (agent === '__request__' && newAgentName.trim()) {
      await supabase.from('agent_requests').insert({
        name: newAgentName.trim(),
        requested_by: user.id,
      } as any);
      toast.success('Agent request submitted for review!');
    }

    const finalAgent = agent === '__request__' ? `Requested: ${newAgentName}` : agent;
    const id = await createPool(name, Number(buyIn), Number(maxPlayers), finalAgent || undefined, provider || undefined, description || undefined);
    if (id) navigate(`/pool/${id}`);
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
      <PageSEO title="Create Pool - Slotz Poolz" description="Create a new slots pool. Set the buy-in, pick a verified agent, and invite friends to play together and split the winnings." />
      <div className="container max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="font-display text-2xl font-bold text-gradient-gold tracking-wider mb-2">
            CREATE POOL
          </h1>
          <p className="text-muted-foreground text-sm">
            Set up a new slots session for your crew
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-6 space-y-5"
        >
          <div className="space-y-2">
            <Label htmlFor="name" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Pool Name
            </Label>
            <div className="relative">
              <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
              <Input
                id="name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Friday Night Spinners"
                className="bg-secondary border-border focus:border-primary pl-10"
              />
            </div>
          </div>

          {/* Verified Agent */}
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              Verified Agent
            </Label>
            <Select value={agent} onValueChange={(v) => { setAgent(v); setShowRequestAgent(false); }}>
              <SelectTrigger className="bg-secondary border-border">
                <SelectValue placeholder="Select a verified agent" />
              </SelectTrigger>
              <SelectContent>
                {allAgents.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
                <SelectItem value="__request__">➕ Request New Agent</SelectItem>
              </SelectContent>
            </Select>
            {agent === '__request__' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                <Input
                  value={newAgentName}
                  onChange={e => setNewAgentName(e.target.value)}
                  placeholder="Enter agent name to request"
                  className="bg-secondary border-border focus:border-primary mt-2"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Your request will be reviewed by an admin
                </p>
              </motion.div>
            )}
          </div>

          {/* Online Provider */}
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-primary" />
              Online Provider
            </Label>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger className="bg-secondary border-border">
                <SelectValue placeholder="Select online provider" />
              </SelectTrigger>
              <SelectContent>
                {ONLINE_PROVIDERS.map((p) => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="buyIn" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Buy-in (SlotzDollarz)
              </Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                <Input
                  id="buyIn"
                  type="number"
                  min="1"
                  value={buyIn}
                  onChange={e => setBuyIn(e.target.value)}
                  placeholder="50"
                  className="bg-secondary border-border focus:border-primary pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxPlayers" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Max Players
              </Label>
              <div className="relative">
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                <Input
                  id="maxPlayers"
                  type="number"
                  min="2"
                  max="20"
                  value={maxPlayers}
                  onChange={e => setMaxPlayers(e.target.value)}
                  placeholder="5"
                  className="bg-secondary border-border focus:border-primary pl-10"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-primary" />
              Session Details (optional)
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value.slice(0, 500))}
              placeholder="Bet amount per spin, target jackpot, rules, etc."
              rows={3}
              className="bg-secondary border-border focus:border-primary resize-none"
            />
            <p className="text-[10px] text-muted-foreground text-right">{description.length}/500</p>
          </div>

          <Button
            type="submit"
            disabled={!name || !buyIn || !maxPlayers}
            className="w-full font-display tracking-wider text-sm h-12 bg-primary text-primary-foreground hover:bg-gold-glow transition-all glow-gold"
          >
            CREATE POOL 🎰
          </Button>
        </motion.form>
      </div>
    </div>
  );
}
