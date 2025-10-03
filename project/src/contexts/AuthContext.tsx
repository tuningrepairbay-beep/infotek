import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { User } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;

    let sessionId: string | null = localStorage.getItem('sessionId');

    const createOrUpdateSession = async () => {
      if (!sessionId) {
        const { data } = await supabase
          .from('user_sessions')
          .insert({
            user_id: user.id,
            user_agent: navigator.userAgent,
          })
          .select()
          .maybeSingle();

        if (data) {
          sessionId = data.id;
          localStorage.setItem('sessionId', sessionId);
        }
      } else {
        await supabase
          .from('user_sessions')
          .update({ last_active: new Date().toISOString() })
          .eq('id', sessionId);
      }
    };

    const checkUserStatus = async () => {
      const { data } = await supabase
        .from('users')
        .select('is_blocked, trial_expires_at')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        const isTrialExpired = data.trial_expires_at && new Date(data.trial_expires_at) < new Date();

        if (isTrialExpired && !data.is_blocked) {
          await supabase
            .from('users')
            .update({ is_blocked: true })
            .eq('id', user.id);
        }

        if (data.is_blocked || isTrialExpired) {
          if (sessionId) {
            await supabase.from('user_sessions').delete().eq('id', sessionId);
            localStorage.removeItem('sessionId');
          }
          setUser(null);
          localStorage.removeItem('user');
        } else {
          await createOrUpdateSession();
        }
      }
    };

    checkUserStatus();
    const interval = setInterval(checkUserStatus, 5000);

    return () => {
      clearInterval(interval);
      if (sessionId) {
        supabase.from('user_sessions').delete().eq('id', sessionId);
        localStorage.removeItem('sessionId');
      }
    };
  }, [user]);

  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = async () => {
    const sessionId = localStorage.getItem('sessionId');
    if (sessionId) {
      await supabase.from('user_sessions').delete().eq('id', sessionId);
      localStorage.removeItem('sessionId');
    }
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
