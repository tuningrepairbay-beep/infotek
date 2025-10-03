import { useState, useEffect } from 'react';
import { X, User as UserIcon, Lock, Shield, Globe, Calendar, Clock } from 'lucide-react';
import type { Domain } from '../lib/supabase';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateUser: (userData: {
    username: string;
    password: string;
    isAdmin: boolean;
    domains: string[];
    accountDurationMonths: number;
    trialHours?: number;
  }) => void;
  domains: Domain[];
}

export function CreateUserModal({ isOpen, onClose, onCreateUser, domains }: CreateUserModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedDomains, setSelectedDomains] = useState<Set<string>>(new Set());
  const [accountDuration, setAccountDuration] = useState(1);
  const [enableTrial, setEnableTrial] = useState(false);
  const [trialHours, setTrialHours] = useState(1);

  useEffect(() => {
    if (!isOpen) {
      setUsername('');
      setPassword('');
      setIsAdmin(false);
      setSelectedDomains(new Set());
      setAccountDuration(1);
      setEnableTrial(false);
      setTrialHours(1);
    }
  }, [isOpen]);

  const handleDomainToggle = (domainId: string) => {
    const newSelected = new Set(selectedDomains);
    if (newSelected.has(domainId)) {
      newSelected.delete(domainId);
    } else {
      newSelected.add(domainId);
    }
    setSelectedDomains(newSelected);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const domainArray = Array.from(selectedDomains);
    onCreateUser({
      username,
      password,
      isAdmin,
      domains: domainArray,
      accountDurationMonths: accountDuration,
      trialHours: enableTrial ? trialHours : undefined
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-slate-800/95 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-700/50 backdrop-blur-xl">
        <div className="sticky top-0 bg-gradient-to-r from-slate-800 to-slate-800/95 border-b border-slate-700/50 p-8 flex items-center justify-between backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-blue-500 to-cyan-500 p-2.5 rounded-xl shadow-lg shadow-blue-500/30">
              <UserIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Create New User</h2>
              <p className="text-sm text-slate-400">Set up user account and domain access</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-7">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="username" className="flex items-center gap-2 text-sm font-semibold text-slate-200 mb-3">
                <UserIcon className="w-4 h-4 text-blue-400" />
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-900/60 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Enter username"
              />
            </div>

            <div>
              <label htmlFor="password" className="flex items-center gap-2 text-sm font-semibold text-slate-200 mb-3">
                <Lock className="w-4 h-4 text-blue-400" />
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-900/60 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Enter password"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center p-4 bg-slate-900/40 rounded-xl border border-slate-700/50">
              <input
                id="isAdmin"
                type="checkbox"
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
                className="w-5 h-5 text-blue-500 bg-slate-800 border-slate-600 rounded-lg focus:ring-blue-500 focus:ring-2"
              />
              <label htmlFor="isAdmin" className="ml-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
                <Shield className="w-4 h-4 text-amber-400" />
                Grant Administrator Privileges
              </label>
            </div>

            <div className="flex items-center p-4 bg-slate-900/40 rounded-xl border border-slate-700/50">
              <input
                id="enableTrial"
                type="checkbox"
                checked={enableTrial}
                onChange={(e) => setEnableTrial(e.target.checked)}
                className="w-5 h-5 text-orange-500 bg-slate-800 border-slate-600 rounded-lg focus:ring-orange-500 focus:ring-2"
              />
              <label htmlFor="enableTrial" className="ml-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
                <Clock className="w-4 h-4 text-orange-400" />
                Enable Trial Period (auto-block after expiration)
              </label>
            </div>
          </div>

          {enableTrial && (
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-5">
              <label className="flex items-center gap-2 text-sm font-semibold text-orange-200 mb-3">
                <Clock className="w-4 h-4 text-orange-400" />
                Trial Duration
              </label>
              <div className="grid grid-cols-4 gap-3">
                {[1, 2, 6, 12].map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => setTrialHours(hours)}
                    className={`px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                      trialHours === hours
                        ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg shadow-orange-500/30 scale-105'
                        : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    {hours}h
                  </button>
                ))}
              </div>
              <p className="text-xs text-orange-300/80 mt-3 flex items-start gap-2">
                <span className="text-orange-400 font-bold">⚠️</span>
                Account will be automatically blocked after {trialHours} hour{trialHours !== 1 ? 's' : ''}
              </p>
            </div>
          )}

          {!enableTrial && (
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-200 mb-3">
                <Calendar className="w-4 h-4 text-cyan-400" />
                Account Access Duration
              </label>
              <div className="grid grid-cols-4 gap-3">
                {[1, 3, 6, 12].map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setAccountDuration(months)}
                    className={`px-5 py-4 rounded-xl text-sm font-bold transition-all duration-200 ${
                      accountDuration === months
                        ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/30 scale-105'
                        : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    {months} {months === 1 ? 'Month' : 'Months'}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-2">Access to all assigned domains will expire after this duration</p>
            </div>
          )}

          <div>
            <div className="flex items-center gap-2 mb-5">
              <Globe className="w-5 h-5 text-green-400" />
              <h3 className="text-lg font-bold text-white">Domain Access</h3>
            </div>
            {domains.length === 0 ? (
              <div className="text-center py-12 bg-slate-900/40 rounded-xl border border-slate-700/50">
                <Globe className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">No domains available</p>
                <p className="text-slate-500 text-xs">Create domains first in the Domains tab</p>
              </div>
            ) : (
              <div className="space-y-3">
                {domains.map((domain) => (
                  <div
                    key={domain.id}
                    className={`p-5 rounded-xl border transition-all duration-200 ${
                      selectedDomains.has(domain.id)
                        ? 'bg-blue-500/10 border-blue-500/50 shadow-lg shadow-blue-500/10'
                        : 'bg-slate-900/40 border-slate-700/50 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedDomains.has(domain.id)}
                        onChange={() => handleDomainToggle(domain.id)}
                        className="mt-1 w-5 h-5 text-blue-500 bg-slate-800 border-slate-600 rounded-lg focus:ring-blue-500 focus:ring-2"
                      />
                      {domain.image_url ? (
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 mt-0.5">
                          <img
                            src={domain.image_url}
                            alt={domain.display_name || domain.domain_name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.parentElement!.innerHTML = `
                                <div class="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                                  <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                  </svg>
                                </div>
                              `;
                            }}
                          />
                        </div>
                      ) : null}
                      <div>
                        <p className="font-semibold text-white text-base">{domain.display_name || domain.domain_name}</p>
                        {domain.description && (
                          <p className="text-sm text-slate-400 mt-0.5">{domain.description}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-4 pt-6 border-t border-slate-700/50">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3.5 bg-slate-700 text-white rounded-xl hover:bg-slate-600 transition-all duration-200 font-semibold border border-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3.5 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 font-semibold shadow-lg shadow-blue-500/30 hover:scale-105"
            >
              Create User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
