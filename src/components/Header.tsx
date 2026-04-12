import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

export default function Header() {
  const location = useLocation();
  const { user, profile, isAdmin, signOut } = useAuth();

  const navItems = [
    { to: '/', label: 'Pools' },
    { to: '/leaderboard', label: '🏆' },
    { to: '/create', label: 'Create' },
    ...(user ? [{ to: '/wallet', label: '💰 Wallet' }] : []),
    ...(isAdmin ? [{ to: '/admin', label: '👑 Admin' }] : []),
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
      <div className="container flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">🎰</span>
          <span className="font-display text-lg font-bold text-gradient-gold tracking-wider">
            SLOTS POOL
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-1">
            {navItems.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={`relative px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                  location.pathname === to
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
                {location.pathname === to && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 rounded-lg bg-primary/10 border border-primary/20"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                )}
              </Link>
            ))}
          </nav>

          {user ? (
            <div className="flex items-center gap-2 ml-2">
              <Link to="/profile" className="text-xs text-muted-foreground hover:text-foreground hidden sm:inline">
                {profile?.avatar_emoji} {profile?.display_name}
              </Link>
              <Button
                size="sm"
                variant="ghost"
                onClick={signOut}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Sign out
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={signOut}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Sign out
              </Button>
            </div>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="text-xs bg-primary text-primary-foreground hover:bg-gold-glow ml-2">
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
