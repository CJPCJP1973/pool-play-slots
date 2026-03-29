import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SLOT_SYMBOLS } from '@/lib/types';

interface SlotMachineProps {
  isSpinning: boolean;
  onResult: (symbols: string[], win: boolean, multiplier: number) => void;
}

function ReelColumn({ spinning, finalSymbol, delay }: { spinning: boolean; finalSymbol: string; delay: number }) {
  const [displaySymbol, setDisplaySymbol] = useState('🎰');
  const [stopped, setStopped] = useState(true);

  useEffect(() => {
    if (spinning) {
      setStopped(false);
      const interval = setInterval(() => {
        setDisplaySymbol(SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]);
      }, 80);

      const timeout = setTimeout(() => {
        clearInterval(interval);
        setDisplaySymbol(finalSymbol);
        setStopped(true);
      }, 1200 + delay);

      return () => {
        clearInterval(interval);
        clearTimeout(timeout);
      };
    }
  }, [spinning, finalSymbol, delay]);

  return (
    <div className="relative w-20 h-24 glass rounded-lg flex items-center justify-center overflow-hidden">
      <motion.div
        animate={stopped ? { scale: [1.2, 1] } : { scale: 1 }}
        transition={{ duration: 0.2 }}
        className="text-4xl"
      >
        {displaySymbol}
      </motion.div>
      {!stopped && (
        <div className="absolute inset-0 bg-gradient-to-b from-card/80 via-transparent to-card/80 pointer-events-none" />
      )}
    </div>
  );
}

export default function SlotMachine({ isSpinning, onResult }: SlotMachineProps) {
  const [reels, setReels] = useState(['🎰', '🎰', '🎰']);

  useEffect(() => {
    if (isSpinning) {
      const results = Array.from({ length: 3 }, () =>
        SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]
      );

      // Bias slightly toward wins for fun
      if (Math.random() < 0.3) {
        results[1] = results[0];
        if (Math.random() < 0.4) results[2] = results[0];
      }

      setReels(results);

      const timeout = setTimeout(() => {
        const allMatch = results[0] === results[1] && results[1] === results[2];
        const twoMatch = results[0] === results[1] || results[1] === results[2] || results[0] === results[2];
        const win = twoMatch;
        const multiplier = allMatch ? 5 : twoMatch ? 1.5 : 0;
        onResult(results, win, multiplier);
      }, 2200);

      return () => clearTimeout(timeout);
    }
  }, [isSpinning]);

  return (
    <div className="flex flex-col items-center">
      <div className="glass rounded-2xl p-6 border-primary/20">
        <div className="flex gap-3">
          {reels.map((symbol, i) => (
            <ReelColumn
              key={i}
              spinning={isSpinning}
              finalSymbol={symbol}
              delay={i * 400}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
