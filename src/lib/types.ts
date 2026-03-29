export interface PoolMember {
  id: string;
  name: string;
  avatar: string;
  buyIn: number;
  joinedAt: Date;
}

export interface SlotPool {
  id: string;
  name: string;
  creator: string;
  buyIn: number;
  maxPlayers: number;
  members: PoolMember[];
  status: 'open' | 'active' | 'completed';
  totalPot: number;
  winnings: number;
  createdAt: Date;
  endedAt?: Date;
}

export const SLOT_SYMBOLS = ['🍒', '🍋', '🔔', '💎', '7️⃣', '🍀', '⭐', '🎰'];

export const AVATAR_COLORS = [
  'hsl(43 96% 56%)',
  'hsl(142 71% 45%)',
  'hsl(200 80% 55%)',
  'hsl(280 70% 55%)',
  'hsl(20 90% 55%)',
  'hsl(340 75% 55%)',
];
