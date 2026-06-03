import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { lovable } from '@/integrations/lovable/index';
import PageSEO from '@/components/PageSEO';

export default function Auth() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [ageVerified, setAgeVerified] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedRules, setAgreedRules] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(result.error.message || 'Google sign-in failed');
        return;
      }
      if (result.redirected) return;
      toast.success('Welcome!');
      navigate('/');
    } catch (err: any) {
      toast.error(err?.message || 'Google sign-in failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!isLogin && (!ageVerified || !agreedTerms || !agreedRules)) {
      toast.error('You must verify your age and agree to the terms & rules');
      setLoading(false);
      return;
    }

    if (isLogin) {
      const { error } = await signIn(email, password);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success('Welcome back!');
        navigate('/');
      }
    } else {
      if (!displayName.trim()) {
        toast.error('Display name is required');
        setLoading(false);
        return;
      }
      const { error } = await signUp(email, password, displayName.trim());
      if (error) {
        toast.error(error.message);
      } else {
        toast.success('Check your email to confirm your account!');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 flex items-center justify-center">
      <PageSEO title="Sign In - Slotz Poolz" description="Sign in or create an account on Slotz Poolz to start joining slots pools and winning together." />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="glass rounded-2xl p-8">
          <div className="text-center mb-6">
            <span className="text-4xl mb-2 block">🎰</span>
            <h1 className="font-display text-xl font-bold text-gradient-gold tracking-wider">
              {isLogin ? 'SIGN IN' : 'SIGN UP'}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              {isLogin ? 'Welcome back, player' : 'Join the pool'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <Input
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Display name"
                className="bg-secondary border-border"
              />
            )}
            <Input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              className="bg-secondary border-border"
              required
            />
            <Input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              className="bg-secondary border-border"
              required
              minLength={6}
            />
            {!isLogin && (
              <div className="space-y-3 text-xs">
                <label className="flex items-start gap-2 cursor-pointer">
                  <Checkbox checked={ageVerified} onCheckedChange={(v) => setAgeVerified(!!v)} className="mt-0.5" />
                  <span className="text-muted-foreground">I confirm I am 18 years of age or older</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <Checkbox checked={agreedTerms} onCheckedChange={(v) => setAgreedTerms(!!v)} className="mt-0.5" />
                  <span className="text-muted-foreground">
                    I agree to the <Link to="/terms" className="text-primary underline" target="_blank">Terms of Service</Link>
                  </span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <Checkbox checked={agreedRules} onCheckedChange={(v) => setAgreedRules(!!v)} className="mt-0.5" />
                  <span className="text-muted-foreground">
                    I agree to the <Link to="/rules" className="text-primary underline" target="_blank">Site Rules</Link>
                  </span>
                </label>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading || (!isLogin ? (!ageVerified || !agreedTerms || !agreedRules) : false)}
              className="w-full font-display tracking-wider bg-primary text-primary-foreground hover:bg-gold-glow glow-gold"
            >
              {loading ? 'Loading...' : isLogin ? 'SIGN IN' : 'CREATE ACCOUNT'}
            </Button>
          </form>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={googleLoading}
            onClick={handleGoogleSignIn}
            className="w-full border-border hover:bg-secondary"
          >
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            {googleLoading ? 'Signing in...' : 'Continue with Google'}
          </Button>

          <button
            onClick={() => setIsLogin(!isLogin)}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground mt-4 transition-colors"
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
