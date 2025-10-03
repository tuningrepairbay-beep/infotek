import { useState, useEffect } from 'react';
import { LogOut, Globe, Clock, CheckCircle, XCircle, ExternalLink, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import type { Domain, UserDomainAccess } from '../lib/supabase';
import ChangePasswordModal from './ChangePasswordModal';

interface DomainWithAccess extends Domain {
  access?: UserDomainAccess;
}

export function UserDashboard() {
  const { user, logout } = useAuth();
  const [domainsWithAccess, setDomainsWithAccess] = useState<DomainWithAccess[]>([]);
  const [loading, setLoading] = useState(true);
  const [showChangePassword, setShowChangePassword] = useState(false);

  useEffect(() => {
    loadUserAccess();
  }, [user]);

  const loadUserAccess = async () => {
    if (!user) return;

    const { data: accessData } = await supabase
      .from('user_domain_access')
      .select('*')
      .eq('user_id', user.id);

    const { data: domainsData } = await supabase
      .from('domains')
      .select('*')
      .order('domain_name');

    if (domainsData && accessData) {
      const enriched = domainsData.map(domain => ({
        ...domain,
        access: accessData.find(acc => acc.domain_id === domain.id)
      }));
      setDomainsWithAccess(enriched);
    }

    setLoading(false);
  };

  const isTrialActive = (trialEnd: string | null) => {
    if (!trialEnd) return false;
    return new Date(trialEnd) > new Date();
  };

  const getTimeRemaining = (trialEnd: string | null) => {
    if (!trialEnd) return null;
    const now = new Date();
    const end = new Date(trialEnd);
    const diff = end.getTime() - now.getTime();

    if (diff <= 0) return 'Expired';

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    return `${minutes}m ${seconds}s remaining`;
  };

  const [timeRemaining, setTimeRemaining] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    const interval = setInterval(() => {
      const newTimeRemaining: { [key: string]: string } = {};
      domainsWithAccess.forEach(domain => {
        if (domain.access?.trial_end) {
          const remaining = getTimeRemaining(domain.access.trial_end);
          if (remaining) {
            newTimeRemaining[domain.id] = remaining;
          }
        }
      });
      setTimeRemaining(newTimeRemaining);
    }, 1000);

    return () => clearInterval(interval);
  }, [domainsWithAccess]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-neutral-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-5" style={{ backgroundImage: 'url(/audi-rs-7-sportback-black-box-richter-2020-5k-8k-3840x2160-2217.jpg)' }}></div>
      <div className="absolute top-0 left-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl"></div>
      <div className="relative z-10">
      <nav className="bg-gray-900/60 backdrop-blur-xl border-b border-gray-700/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <img
                src="/Screenshot 2025-10-02 045630.png"
                alt="Infotek Logo"
                className="h-8 w-auto"
              />
              <div className="h-12 w-px bg-gray-700"></div>
              <h1 className="text-xl font-bold text-white">My Applications</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-300">Welcome, {user?.username}</span>
              <button
                onClick={() => setShowChangePassword(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-orange-600/20 text-orange-300 rounded-lg hover:bg-orange-600/30 transition duration-200 border border-orange-500/30"
              >
                <Lock className="w-4 h-4" />
                <span>Change Password</span>
              </button>
              <button
                onClick={logout}
                className="flex items-center space-x-2 px-4 py-2 bg-rose-600/20 text-rose-300 rounded-lg hover:bg-rose-600/30 transition duration-200 border border-rose-500/30"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-[1600px] mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-white mb-2">Welcome back, {user?.username}</h1>
          <p className="text-gray-400 text-lg">Access your applications and manage your account</p>
        </div>

        {user?.trial_expires_at ? (
          <div className={`mb-8 p-6 rounded-2xl border-2 ${
            new Date(user.trial_expires_at) < new Date()
              ? 'bg-red-500/10 border-red-500/30'
              : 'bg-gradient-to-r from-orange-500/10 to-amber-500/10 border-orange-500/30'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-xl font-bold mb-2 ${
                  new Date(user.trial_expires_at) < new Date() ? 'text-red-400' : 'text-orange-400'
                }`}>
                  Trial Status
                </h3>
                <p className="text-gray-300">
                  Your trial {new Date(user.trial_expires_at) < new Date() ? 'expired on' : 'expires on'}{' '}
                  <span className="font-semibold text-white">
                    {new Date(user.trial_expires_at).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </p>
              </div>
              <Clock className={`w-12 h-12 ${
                new Date(user.trial_expires_at) < new Date() ? 'text-red-400' : 'text-orange-400'
              }`} />
            </div>
          </div>
        ) : user?.account_expiry && (() => {
          const now = new Date();
          const expiry = new Date(user.account_expiry);
          const daysUntilExpiry = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

          const isExpired = daysUntilExpiry < 0;
          const isWarning = daysUntilExpiry >= 0 && daysUntilExpiry <= 5;
          const isGood = daysUntilExpiry > 10;
          const isOrange = daysUntilExpiry > 5 && daysUntilExpiry <= 10;

          const bgColor = isExpired ? 'bg-red-500/10 border-red-500/30' :
                         isWarning ? 'bg-red-500/10 border-red-500/30' :
                         isOrange ? 'bg-orange-500/10 border-orange-500/30' :
                         'bg-green-500/10 border-green-500/30';

          const textColor = isExpired ? 'text-red-400' :
                           isWarning ? 'text-red-400' :
                           isOrange ? 'text-orange-400' :
                           'text-green-400';

          return (
            <div className={`mb-8 p-6 rounded-2xl border-2 ${bgColor}`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-xl font-bold mb-2 ${textColor}`}>
                    Account Status
                  </h3>
                  <p className="text-gray-300">
                    Your account {isExpired ? 'expired on' : 'expires on'}{' '}
                    <span className="font-semibold text-white">
                      {expiry.toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </p>
                </div>
                <Clock className={`w-12 h-12 ${textColor}`} />
              </div>
            </div>
          );
        })()}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-300">Loading...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {domainsWithAccess.map((domain) => {
              const hasAccess = domain.access?.has_access || false;
              const hasTrial = domain.access?.trial_start != null;
              const trialActive = hasTrial && isTrialActive(domain.access?.trial_end || null);

              return (
                <div
                  key={domain.id}
                  className={`group backdrop-blur-xl rounded-2xl p-8 border-2 transition-all duration-300 hover:scale-[1.02] ${
                    hasAccess
                      ? 'bg-gradient-to-br from-gray-900/80 to-gray-800/80 border-gray-700/50 hover:border-orange-500/50 hover:shadow-2xl hover:shadow-orange-500/20'
                      : 'bg-gradient-to-br from-rose-900/20 to-red-900/20 border-rose-500/40 hover:border-rose-500/60'
                  }`}
                >
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center space-x-4">
                      {domain.image_url ? (
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 ring-2 ring-gray-700/50 group-hover:ring-orange-500/50 transition-all">
                          <img
                            src={domain.image_url}
                            alt={domain.display_name || domain.domain_name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const parent = e.currentTarget.parentElement;
                              if (parent) {
                                parent.innerHTML = `
                                  <div class="w-12 h-12 rounded-lg ${hasAccess ? 'bg-green-500/20' : 'bg-red-500/20'} flex items-center justify-center">
                                    <svg class="w-6 h-6 ${hasAccess ? 'text-green-400' : 'text-red-400'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                    </svg>
                                  </div>
                                `;
                              }
                            }}
                          />
                        </div>
                      ) : (
                        <div className={`p-4 rounded-xl ${hasAccess ? 'bg-orange-500/20 ring-2 ring-orange-500/50' : 'bg-rose-500/20 ring-2 ring-rose-500/50'}`}>
                          <Globe className={`w-8 h-8 ${hasAccess ? 'text-orange-400' : 'text-rose-400'}`} />
                        </div>
                      )}
                      <div>
                        <h3 className="text-white font-bold text-xl mb-1">{domain.display_name || domain.domain_name}</h3>
                        <p className="text-gray-400">{domain.description}</p>
                      </div>
                    </div>
                    {hasAccess && (
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/20 border border-green-500/30 rounded-full">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span className="text-green-400 text-sm font-medium">Active</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">

                    {hasTrial && (
                      <div className={`p-3 rounded-lg border ${
                        trialActive
                          ? 'bg-orange-500/10 border-orange-500/30'
                          : 'bg-gray-800/10 border-gray-700/30'
                      }`}>
                        <div className="flex items-center space-x-2 mb-2">
                          <Clock className={`w-4 h-4 ${trialActive ? 'text-orange-400' : 'text-gray-400'}`} />
                          <span className={`text-sm font-medium ${trialActive ? 'text-orange-400' : 'text-gray-400'}`}>
                            {trialActive ? 'Trial Active' : 'Trial Expired'}
                          </span>
                        </div>
                        {trialActive && (
                          <p className="text-orange-300 text-sm">
                            {timeRemaining[domain.id] || 'Calculating...'}
                          </p>
                        )}
                        {!trialActive && domain.access?.trial_end && (
                          <p className="text-gray-400 text-sm">
                            Expired: {new Date(domain.access.trial_end).toLocaleString()}
                          </p>
                        )}
                      </div>
                    )}

                    {hasAccess && !hasTrial && (
                      <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                        <p className="text-green-400 text-sm">Full access granted</p>
                      </div>
                    )}

                    {!hasAccess && !hasTrial && (
                      <div className="p-3 bg-gray-800/10 border border-gray-700/30 rounded-lg">
                        <p className="text-gray-400 text-sm">No access assigned</p>
                      </div>
                    )}

                    {domain.access && (
                      <div className="p-3 bg-white/5 rounded-lg space-y-1.5 text-xs">
                        {domain.access.created_at && (
                          <div className="flex justify-between items-center text-gray-400">
                            <span>Access Granted:</span>
                            <span className="font-medium text-gray-300">
                              {new Date(domain.access.created_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        )}
                        {domain.access.access_duration && (
                          <div className="flex justify-between items-center text-gray-400">
                            <span>Expires:</span>
                            <span className={`font-medium ${
                              new Date(domain.access.access_duration) < new Date() ? 'text-red-400' : 'text-green-400'
                            }`}>
                              {new Date(domain.access.access_duration).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {hasAccess && (
                      <a
                        href={domain.domain_name.startsWith('http') ? domain.domain_name : `https://${domain.domain_name}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full mt-4 flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold rounded-xl transition-all duration-300 hover:shadow-2xl hover:shadow-orange-500/40 hover:scale-105 group"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          const url = domain.domain_name.startsWith('http') ? domain.domain_name : `https://${domain.domain_name}`;
                          window.open(url, '_blank', 'noopener,noreferrer');
                        }}
                      >
                        <span>Launch Application</span>
                        <ExternalLink className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}

            {domainsWithAccess.length === 0 && (
              <div className="col-span-full text-center py-12">
                <Globe className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">No domains available</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-16 p-6 bg-gradient-to-r from-orange-500/10 to-amber-500/10 backdrop-blur-xl border-2 border-orange-500/30 rounded-2xl">
          <p className="text-gray-300 text-center">
            <span className="font-bold text-orange-400">Important:</span> Accounts are limited to 1 active session. For multiple concurrent sessions, contact your administrator for special pricing.
          </p>
        </div>
      </div>
      </div>
      {showChangePassword && user && (
        <ChangePasswordModal
          userId={user.id}
          onClose={() => setShowChangePassword(false)}
        />
      )}
    </div>
  );
}
