import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePool } from '@/lib/pool-store';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DollarSign, Users, Sparkles } from 'lucide-react';

export default function CreatePool() {
  const navigate = useNavigate();
  const { createPool } = usePool();
  const [name, setName] = useState('');
  const [buyIn, setBuyIn] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('');
  const [creatorName, setCreatorName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !buyIn || !maxPlayers || !creatorName) return;
    const id = createPool(name, Number(buyIn), Number(maxPlayers), creatorName);
    navigate(`/pool/${id}`);
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4">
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
            <Label htmlFor="creatorName" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Your Name
            </Label>
            <Input
              id="creatorName"
              value={creatorName}
              onChange={e => setCreatorName(e.target.value)}
              placeholder="e.g. BigMike"
              className="bg-secondary border-border focus:border-primary"
            />
          </div>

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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="buyIn" className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Buy-in Amount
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

          <Button
            type="submit"
            disabled={!name || !buyIn || !maxPlayers || !creatorName}
            className="w-full font-display tracking-wider text-sm h-12 bg-primary text-primary-foreground hover:bg-gold-glow transition-all glow-gold"
          >
            CREATE POOL 🎰
          </Button>
        </motion.form>
      </div>
    </div>
  );
}
