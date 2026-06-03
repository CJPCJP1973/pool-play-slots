import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function Header() {
  const location = useLocation();
  const { user, profile, isAdmin, signOut } = useAuth();

  const navItems = [
    { to: '/', label: '🎰 Pools' },
    { to: '/leaderboard', label: '🏆 Leaderboard' },
    { to: '/create', label: '➕ Create Pool' },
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

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" aria-label="Toggle menu" className="text-muted-foreground">
              <Menu className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {user && profile && (
              <>
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="w-full cursor-pointer">
                    {profile.avatar_emoji} {profile.display_name}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            {navItems.map(({ to, label }) => (
              <DropdownMenuItem key={to} asChild>
                <Link
                  to={to}
                  className={`w-full cursor-pointer ${
                    location.pathname === to ? 'text-primary font-semibold' : ''
                  }`}
                >
                  {label}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            {user ? (
              <DropdownMenuItem onClick={signOut} className="cursor-pointer">
                🚪 Sign out
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem asChild>
                <Link to="/auth" className="w-full cursor-pointer">
                  🔑 Sign in
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
