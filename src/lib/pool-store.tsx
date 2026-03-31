import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { SlotPool, PoolMember } from './types';

interface PoolState {
  pools: SlotPool[];
  createPool: (name: string, buyIn: number, maxPlayers: number, creatorName: string) => string;
  joinPool: (poolId: string, playerName: string) => void;
  startSession: (poolId: string) => void;
  endSession: (poolId: string, winnings: number) => void;
  deletePool: (poolId: string) => void;
}

const generateId = () => Math.random().toString(36).substring(2, 10);

const DEMO_POOLS: SlotPool[] = [
  {
    id: 'demo-1',
    name: 'High Rollers Club',
    creator: 'BigMike',
    buyIn: 50,
    maxPlayers: 5,
    members: [
      { id: '1', name: 'BigMike', avatar: '🎰', buyIn: 50, joinedAt: new Date() },
      { id: '2', name: 'LuckyLisa', avatar: '🍀', buyIn: 50, joinedAt: new Date() },
      { id: '3', name: 'AceKing', avatar: '♠️', buyIn: 50, joinedAt: new Date() },
    ],
    status: 'open',
    totalPot: 150,
    winnings: 0,
    createdAt: new Date(Date.now() - 3600000),
  },
  {
    id: 'demo-2',
    name: 'Penny Spinners',
    creator: 'SlotQueen',
    buyIn: 10,
    maxPlayers: 10,
    members: [
      { id: '4', name: 'SlotQueen', avatar: '👑', buyIn: 10, joinedAt: new Date() },
      { id: '5', name: 'Spinner99', avatar: '🎲', buyIn: 10, joinedAt: new Date() },
    ],
    status: 'open',
    totalPot: 20,
    winnings: 0,
    createdAt: new Date(Date.now() - 7200000),
  },
  {
    id: 'demo-3',
    name: 'Diamond Session',
    creator: 'VegasVince',
    buyIn: 100,
    maxPlayers: 4,
    members: [
      { id: '6', name: 'VegasVince', avatar: '💎', buyIn: 100, joinedAt: new Date() },
      { id: '7', name: 'JackpotJen', avatar: '🌟', buyIn: 100, joinedAt: new Date() },
      { id: '8', name: 'BettyBets', avatar: '🎯', buyIn: 100, joinedAt: new Date() },
      { id: '9', name: 'ChipCharlie', avatar: '🪙', buyIn: 100, joinedAt: new Date() },
    ],
    status: 'completed',
    totalPot: 400,
    winnings: 620,
    createdAt: new Date(Date.now() - 86400000),
    endedAt: new Date(Date.now() - 43200000),
  },
];

const PoolContext = createContext<PoolState | null>(null);

export function PoolProvider({ children }: { children: ReactNode }) {
  const [pools, setPools] = useState<SlotPool[]>(DEMO_POOLS);

  const createPool = useCallback((name: string, buyIn: number, maxPlayers: number, creatorName: string) => {
    const id = generateId();
    const newPool: SlotPool = {
      id,
      name,
      creator: creatorName,
      buyIn,
      maxPlayers,
      members: [{
        id: generateId(),
        name: creatorName,
        avatar: '🎰',
        buyIn,
        joinedAt: new Date(),
      }],
      status: 'open',
      totalPot: buyIn,
      winnings: 0,
      createdAt: new Date(),
    };
    setPools(prev => [newPool, ...prev]);
    return id;
  }, []);

  const joinPool = useCallback((poolId: string, playerName: string) => {
    setPools(prev => prev.map(pool => {
      if (pool.id !== poolId || pool.members.length >= pool.maxPlayers) return pool;
      const newMember: PoolMember = {
        id: generateId(),
        name: playerName,
        avatar: ['🎲', '🍀', '⭐', '🎯', '🪙', '👑'][Math.floor(Math.random() * 6)],
        buyIn: pool.buyIn,
        joinedAt: new Date(),
      };
      return {
        ...pool,
        members: [...pool.members, newMember],
        totalPot: pool.totalPot + pool.buyIn,
      };
    }));
  }, []);

  const startSession = useCallback((poolId: string) => {
    setPools(prev => prev.map(pool =>
      pool.id === poolId ? { ...pool, status: 'active' as const } : pool
    ));
  }, []);

  const endSession = useCallback((poolId: string, winnings: number) => {
    setPools(prev => prev.map(pool =>
      pool.id === poolId ? { ...pool, status: 'completed' as const, winnings, endedAt: new Date() } : pool
    ));
  }, []);

  const deletePool = useCallback((poolId: string) => {
    setPools(prev => prev.filter(pool => pool.id !== poolId));
  }, []);

  return (
    <PoolContext.Provider value={{ pools, createPool, joinPool, startSession, endSession, deletePool }}>
      {children}
    </PoolContext.Provider>
  );
}

export function usePool() {
  const ctx = useContext(PoolContext);
  if (!ctx) throw new Error('usePool must be used within PoolProvider');
  return ctx;
}
