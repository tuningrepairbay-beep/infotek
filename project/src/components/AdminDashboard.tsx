import { useState, useEffect } from 'react';
import { LogOut, Users, Globe, Plus, Trash2, Shield, CreditCard as Edit2, Search, Calendar, Clock, Ban, CheckCircle, UserPlus, Activity, Lock, Smartphone, Fingerprint } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { createUser } from '../lib/auth';
import type { User, Domain, UserDomainAccess, UserSession } from '../lib/supabase';
import { CreateUserModal } from './CreateUserModal';
import { EditUserModal } from './EditUserModal';
import ChangePasswordModal from './ChangePasswordModal';

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [userDomainMap, setUserDomainMap] = useState<Map<string, string[]>>(new Map());
  const [creatorMap, setCreatorMap] = useState<Map<string, string>>(new Map());
  const [userSessionsMap, setUserSessionsMap] = useState<Map<string, UserSession[]>>(new Map());
  const [activeTab, setActiveTab] = useState<'users' | 'domains' | 'sessions'>('users');
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionSearchQuery, setSessionSearchQuery] = useState('');
  const [showChangePassword, setShowChangePassword] = useState(false);

  const [newDomainName, setNewDomainName] = useState('');
  const [newDomainDisplayName, setNewDomainDisplayName] = useState('');
  const [newDomainDesc, setNewDomainDesc] = useState('');
  const [newDomainImageFile, setNewDomainImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    const [usersRes, domainsRes, accessRes, sessionsRes] = await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: false }),
      supabase.from('domains').select('*').order('created_at', { ascending: false }),
      supabase.from('user_domain_access').select('user_id, domain_id'),
      supabase.from('user_sessions').select('*').order('last_active', { ascending: false })
    ]);

    if (usersRes.data) {
      setUsers(usersRes.data);

      const creatorMapping = new Map<string, string>();
      usersRes.data.forEach((u: User) => {
        if (u.created_by) {
          const creator = usersRes.data.find((cu: User) => cu.id === u.created_by);
          if (creator) {
            creatorMapping.set(u.id, creator.username);
          }
        }
      });
      setCreatorMap(creatorMapping);
    }
    if (domainsRes.data) setDomains(domainsRes.data);

    if (accessRes.data && domainsRes.data) {
      const map = new Map<string, string[]>();
      accessRes.data.forEach((access: { user_id: string; domain_id: string }) => {
        const domain = domainsRes.data.find(d => d.id === access.domain_id);
        const displayName = domain?.display_name || domain?.domain_name;
        if (displayName) {
          const existing = map.get(access.user_id) || [];
          map.set(access.user_id, [...existing, displayName]);
        }
      });
      setUserDomainMap(map);
    }

    if (sessionsRes.data) {
      const sessionsMap = new Map<string, UserSession[]>();
      sessionsRes.data.forEach((session: UserSession) => {
        const existing = sessionsMap.get(session.user_id) || [];
        sessionsMap.set(session.user_id, [...existing, session]);
      });
      setUserSessionsMap(sessionsMap);
    }
  };

  const handleCreateUser = async (userData: {
    username: string;
    password: string;
    isAdmin: boolean;
    domains: string[];
    accountDurationMonths: number;
    trialHours?: number;
  }) => {
    const newUser = await createUser(userData.username, userData.password, userData.isAdmin);
    if (newUser) {
      const accountExpiry = new Date();
      accountExpiry.setMonth(accountExpiry.getMonth() + userData.accountDurationMonths);

      const updateData: any = {
        account_expiry: accountExpiry.toISOString(),
        account_duration_months: userData.accountDurationMonths,
        created_by: user?.id,
      };

      if (userData.trialHours) {
        const trialExpiry = new Date();
        trialExpiry.setHours(trialExpiry.getHours() + userData.trialHours);
        updateData.trial_expires_at = trialExpiry.toISOString();
      }

      await supabase
        .from('users')
        .update(updateData)
        .eq('id', newUser.id);

      for (const domainId of userData.domains) {
        await supabase.from('user_domain_access').insert({
          user_id: newUser.id,
          domain_id: domainId,
          has_access: true,
        });
      }

      await loadData();
      setIsCreateUserModalOpen(false);
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setIsEditUserModalOpen(true);
  };

  const handleDeleteUser = async (userId: string) => {
    await supabase.from('users').delete().eq('id', userId);
    setUsers(users.filter(u => u.id !== userId));
  };

  const handleToggleBlockUser = async (userId: string, currentBlockStatus: boolean) => {
    const { data } = await supabase
      .from('users')
      .update({ is_blocked: !currentBlockStatus })
      .eq('id', userId)
      .select()
      .single();

    if (data) {
      setUsers(users.map(u => u.id === userId ? data : u));
    }
  };

  const handleDeleteFingerprint = async (userId: string) => {
    const confirmed = window.confirm('Are you sure you want to delete the device fingerprint? This will allow the user to log in from a new device.');
    if (!confirmed) return;

    const { error } = await supabase
      .from('user_sessions')
      .delete()
      .eq('user_id', userId);

    if (!error) {
      await loadData();
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewDomainImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();

    let imageUrl = null;

    if (newDomainImageFile) {
      const fileExt = newDomainImageFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('domain-images')
        .upload(fileName, newDomainImageFile);

      if (!uploadError) {
        const { data: { publicUrl } } = supabase.storage
          .from('domain-images')
          .getPublicUrl(fileName);
        imageUrl = publicUrl;
      }
    }

    const { data } = await supabase
      .from('domains')
      .insert({
        domain_name: newDomainName,
        display_name: newDomainDisplayName || null,
        description: newDomainDesc,
        image_url: imageUrl
      })
      .select()
      .single();

    if (data) {
      setDomains([data, ...domains]);
      setNewDomainName('');
      setNewDomainDisplayName('');
      setNewDomainDesc('');
      setNewDomainImageFile(null);
      setImagePreview('');
    }
  };

  const handleDeleteDomain = async (domainId: string) => {
    await supabase.from('domains').delete().eq('id', domainId);
    setDomains(domains.filter(d => d.id !== domainId));
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-neutral-950 relative overflow-hidden flex">
      <div className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-5" style={{ backgroundImage: 'url(/audi-rs-7-sportback-black-box-richter-2020-5k-8k-3840x2160-2217.jpg)' }}></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl"></div>

      {/* Sidebar */}
      <div className="relative z-10 w-72 bg-gray-900/80 backdrop-blur-xl border-r border-gray-700/30 flex flex-col">
        <div className="p-6 border-b border-gray-700/30">
          <div className="flex items-center space-x-3 mb-6">
            <div className="bg-gradient-to-br from-orange-500 to-amber-600 p-3 rounded-xl shadow-xl shadow-orange-500/30">
              <Shield className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Infotek</h1>
              <p className="text-xs text-gray-400">Admin Panel</p>
            </div>
          </div>
          <div className="px-3 py-2 bg-gray-800/50 rounded-lg border border-gray-700">
            <p className="text-xs text-gray-400">Logged in as</p>
            <p className="text-sm font-semibold text-white truncate">{user?.username}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-300 ${
              activeTab === 'users'
                ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Users</span>
          </button>
          {user?.is_super_admin && (
            <button
              onClick={() => setActiveTab('domains')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-300 ${
                activeTab === 'domains'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
              }`}
            >
              <Globe className="w-5 h-5" />
              <span>Domains</span>
            </button>
          )}
          <button
            onClick={() => setActiveTab('sessions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-300 ${
              activeTab === 'sessions'
                ? 'bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
            }`}
          >
            <Activity className="w-5 h-5" />
            <span>Sessions</span>
          </button>
        </nav>

        <div className="p-4 border-t border-gray-700/30 space-y-2">
          <button
            onClick={() => setShowChangePassword(true)}
            className="w-full flex items-center gap-3 px-4 py-3 bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 rounded-xl transition-all duration-200 border border-orange-500/30"
          >
            <Lock className="w-5 h-5" />
            <span className="font-medium">Change Password</span>
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 rounded-xl transition-all duration-200 border border-rose-500/30"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-auto">
        <div className="max-w-[1600px] mx-auto p-8">

        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-white mb-2">User Management</h2>
                <p className="text-gray-400">Manage all user accounts and permissions</p>
              </div>
              <button
                onClick={() => setIsCreateUserModalOpen(true)}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-xl hover:from-orange-700 hover:to-amber-700 transition-all duration-300 font-semibold shadow-lg shadow-orange-500/30 hover:scale-105"
              >
                <Plus className="w-5 h-5" />
                <span>Create User</span>
              </button>
            </div>

            <div className="bg-gray-900/60 backdrop-blur-xl rounded-2xl border border-gray-700/30 overflow-hidden">
              <div className="p-6 border-b border-gray-700/30">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search by username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="p-6">
                <div className="mb-4 flex flex-wrap gap-3 text-xs text-white font-medium">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-rose-900/20 border border-rose-500/50 flex items-center justify-center">
                      <div className="w-2 h-2 bg-rose-500 rounded"></div>
                    </div>
                    <span>Expired Account/Trial</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded bg-amber-900/20 border border-amber-500/50 flex items-center justify-center">
                      <div className="w-2 h-2 bg-amber-500 rounded"></div>
                    </div>
                    <span>Blocked Account</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Edit2 className="w-4 h-4 text-orange-400" />
                    <span>Edit User</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Ban className="w-4 h-4 text-amber-400" />
                    <span>Block User</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-gray-400" />
                    <span>Unblock User</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-violet-400" />
                    <span>Clear Device</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    <span>Delete User</span>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {users.length === 0 ? (
                  <div className="text-center py-16">
                    <Users className="w-16 h-16 text-gray-600/30 mx-auto mb-4" />
                    <p className="text-gray-300 text-lg">No users yet</p>
                    <p className="text-gray-500 text-sm">Create your first user to get started</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {users
                      .filter((u) => u.username.toLowerCase().includes(searchQuery.toLowerCase()))
                      .map((u) => {
                        const isTrialExpired = u.trial_expires_at && new Date(u.trial_expires_at) < new Date();
                        const isAccountExpired = u.account_expiry && new Date(u.account_expiry) < new Date();
                        const isExpired = isTrialExpired || isAccountExpired;

                        return (
                      <div key={u.id} className={`group flex items-center gap-6 p-4 rounded-xl border-2 transition-all duration-300 hover:shadow-2xl ${
                        isExpired
                          ? 'bg-gradient-to-r from-rose-900/20 to-red-900/20 border-rose-500/50 hover:border-rose-400'
                          : u.is_blocked
                          ? 'bg-gradient-to-r from-amber-900/20 to-orange-900/20 border-amber-500/50 hover:border-amber-400'
                          : 'bg-gray-800/40 border-gray-700/50 hover:border-orange-500/50 hover:bg-gray-800/60'
                      }`}>
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`w-14 h-14 rounded-xl flex items-center justify-center font-bold text-xl shrink-0 ring-2 ${
                            u.is_admin
                              ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30 ring-amber-500/50'
                              : 'bg-gradient-to-br from-orange-400 to-amber-500 text-white shadow-lg shadow-orange-500/30 ring-orange-500/50'
                          }`}>
                            {u.username.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <p className="text-white font-bold text-xl">{u.username}</p>
                              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                u.is_admin
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50'
                                  : 'bg-gray-700/50 text-gray-300 border border-gray-600'
                              }`}>
                                {u.is_admin ? 'ADMIN' : 'USER'}
                              </span>
                              {isExpired && (
                                <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/50">
                                  EXPIRED
                                </span>
                              )}
                              {u.is_blocked && (
                                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/50">
                                  BLOCKED
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-4 gap-3">
                              <div className="flex items-center gap-2">
                                <Globe className="w-4 h-4 text-orange-400" />
                                <div>
                                  <p className="text-xs text-gray-400">Domains</p>
                                  <p className="text-sm font-bold text-white">{userDomainMap.get(u.id)?.length || 0}</p>
                                </div>
                              </div>
                              {u.account_expiry && (
                                <div className="flex items-center gap-2">
                                  <Clock className="w-4 h-4 text-orange-400" />
                                  <div>
                                    <p className="text-xs text-gray-400">Expiry</p>
                                    <p className={`text-sm font-bold ${
                                      new Date(u.account_expiry) < new Date() ? 'text-rose-400' : 'text-green-400'
                                    }`}>
                                      {new Date(u.account_expiry).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </p>
                                  </div>
                                </div>
                              )}
                              {userSessionsMap.get(u.id) && userSessionsMap.get(u.id)!.length > 0 && (
                                <div className="flex items-center gap-2">
                                  <Activity className="w-4 h-4 text-green-400" />
                                  <div>
                                    <p className="text-xs text-gray-400">Sessions</p>
                                    <p className="text-sm font-bold text-green-400">{userSessionsMap.get(u.id)!.length}</p>
                                  </div>
                                </div>
                              )}
                              {creatorMap.get(u.id) && (
                                <div className="flex items-center gap-2">
                                  <UserPlus className="w-4 h-4 text-orange-400" />
                                  <div>
                                    <p className="text-xs text-gray-400">Created By</p>
                                    <p className="text-sm font-bold text-white truncate">{creatorMap.get(u.id)}</p>
                                  </div>
                                </div>
                              )}
                              {(() => {
                                const sessions = userSessionsMap.get(u.id);
                                if (!sessions || sessions.length === 0) return null;

                                const sessionWithFingerprint = sessions.find(s => s.device_fingerprint);
                                if (!sessionWithFingerprint?.device_fingerprint) return null;

                                return (
                                  <div className="flex items-center gap-2">
                                    <Fingerprint className="w-4 h-4 text-violet-400" />
                                    <p className="text-xs font-mono text-violet-400">
                                      {sessionWithFingerprint.device_fingerprint}
                                    </p>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>
                        <div className="flex items-center gap-2 pl-4 border-l-2 border-gray-700">
                          <button
                            onClick={() => handleEditUser(u)}
                            className="p-3 bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 rounded-xl transition-all duration-200 hover:scale-110 border border-orange-500/30"
                            title="Edit user"
                          >
                            <Edit2 className="w-5 h-5" />
                          </button>
                          {u.id !== user?.id && (
                            <>
                              {userSessionsMap.get(u.id) && userSessionsMap.get(u.id)!.length > 0 && (
                                <button
                                  onClick={() => handleDeleteFingerprint(u.id)}
                                  className="p-3 bg-violet-500/20 text-violet-400 hover:bg-violet-500/30 rounded-xl transition-all duration-200 hover:scale-110 border border-violet-500/30"
                                  title="Clear device fingerprint"
                                >
                                  <Smartphone className="w-5 h-5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleToggleBlockUser(u.id, u.is_blocked)}
                                className={`p-3 rounded-xl transition-all duration-200 hover:scale-110 border ${
                                  u.is_blocked
                                    ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30 border-green-500/30'
                                    : 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border-amber-500/30'
                                }`}
                                title={u.is_blocked ? 'Unblock user' : 'Block user'}
                              >
                                {u.is_blocked ? <CheckCircle className="w-5 h-5" /> : <Ban className="w-5 h-5" />}
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u.id)}
                                className="p-3 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 rounded-xl transition-all duration-200 hover:scale-110 border border-rose-500/30"
                                title="Delete user"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </>
                          )}
                        </div>
                        </div>
                      </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'domains' && user?.is_super_admin && (
          <div className="space-y-6">
            <div className="bg-gray-900/60 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-700/30 overflow-hidden">
              <div className="bg-gray-800/50 px-8 py-6 border-b border-gray-700/30">
                <h2 className="text-2xl font-bold text-white mb-1">Add New Domain</h2>
                <p className="text-sm text-gray-300">Register a new domain for access control</p>
              </div>
              <div className="p-6">
                <form onSubmit={handleCreateDomain} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-white mb-2">Domain URL</label>
                      <input
                        type="text"
                        value={newDomainName}
                        onChange={(e) => setNewDomainName(e.target.value)}
                        placeholder="example.com"
                        required
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                      />
                      <p className="text-xs text-gray-400 mt-1">The actual URL (hidden from users)</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-white mb-2">Display Name</label>
                      <input
                        type="text"
                        value={newDomainDisplayName}
                        onChange={(e) => setNewDomainDisplayName(e.target.value)}
                        placeholder="My App"
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                      />
                      <p className="text-xs text-gray-400 mt-1">Name shown to customers</p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Description</label>
                    <input
                      type="text"
                      value={newDomainDesc}
                      onChange={(e) => setNewDomainDesc(e.target.value)}
                      placeholder="Production environment"
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Domain Image (Optional)</label>
                    <div className="flex items-center gap-4">
                      {imagePreview && (
                        <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-gray-600">
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="block w-full text-sm text-gray-300 file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-orange-600 file:text-white hover:file:bg-orange-700 file:cursor-pointer file:transition-all"
                        />
                        <p className="text-xs text-gray-400 mt-2">Upload an image file (PNG, JPG, etc.)</p>
                      </div>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-xl hover:from-orange-700 hover:to-amber-700 transition-all duration-200 font-semibold shadow-lg shadow-orange-500/30 hover:scale-105"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add Domain</span>
                  </button>
                </form>
              </div>
            </div>

            <div className="bg-gray-900/60 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-700/30 overflow-hidden">
              <div className="bg-gray-800/50 px-8 py-6 border-b border-gray-700/30">
                <h2 className="text-2xl font-bold text-white mb-1">All Domains</h2>
                <p className="text-sm text-gray-300">Manage registered domains</p>
              </div>
              <div className="p-6">
                {domains.length === 0 ? (
                  <div className="text-center py-16">
                    <Globe className="w-16 h-16 text-gray-600/30 mx-auto mb-4" />
                    <p className="text-gray-300 text-lg">No domains registered</p>
                    <p className="text-gray-500 text-sm">Add your first domain to start managing access</p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {domains.map((d) => (
                      <div key={d.id} className="group flex items-center justify-between p-5 bg-gray-900/60 hover:bg-gray-900/80 rounded-lg border border-gray-500/20 hover:border-gray-500/40 transition-all duration-200 hover:shadow-xl">
                        <div className="flex items-center gap-4">
                          {d.image_url ? (
                            <div className="w-12 h-12 rounded-xl overflow-hidden shadow-lg shrink-0">
                              <img
                                src={d.image_url}
                                alt={d.domain_name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.parentElement!.innerHTML = `
                                    <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/30">
                                      <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                      </svg>
                                    </div>
                                  `;
                                }}
                              />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/30">
                              <Globe className="w-6 h-6 text-white" />
                            </div>
                          )}
                          <div>
                            <p className="text-white font-semibold text-lg">{d.domain_name}</p>
                            <p className="text-gray-300 text-sm">{d.description || 'No description'}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteDomain(d.id)}
                          className="p-3 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded-lg transition-all duration-200 hover:scale-110"
                          title="Delete domain"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sessions' && (
          <div className="space-y-6">
            <div className="bg-gray-900/60 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-700/30 overflow-hidden">
              <div className="bg-gray-800/50 px-8 py-6 border-b border-gray-700/30">
                <div className="mb-5">
                  <h2 className="text-2xl font-bold text-white mb-1">Active Sessions</h2>
                  <p className="text-sm text-gray-400">Monitor all active user sessions in real-time</p>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search sessions by username or IP address..."
                    value={sessionSearchQuery}
                    onChange={(e) => setSessionSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all"
                  />
                </div>
              </div>
              <div className="p-6">
                {Array.from(userSessionsMap.entries()).length === 0 ? (
                  <div className="text-center py-16">
                    <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400 text-lg">No active sessions</p>
                    <p className="text-gray-500 text-sm">Users will appear here when they log in</p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {Array.from(userSessionsMap.entries())
                      .filter(([userId, sessions]) => {
                        const sessionUser = users.find(u => u.id === userId);
                        if (!sessionUser) return false;

                        const query = sessionSearchQuery.toLowerCase();
                        const matchesUsername = sessionUser.username.toLowerCase().includes(query);
                        const matchesIP = sessions.some(s =>
                          s.ip_address?.toLowerCase().includes(query)
                        );

                        return matchesUsername || matchesIP;
                      })
                      .map(([userId, sessions]) => {
                        const sessionUser = users.find(u => u.id === userId);
                        if (!sessionUser) return null;

                        return sessions.map((session) => (
                        <div key={session.id} className="group flex items-start justify-between p-5 bg-gray-900/40 hover:bg-gray-900/60 rounded-xl border border-gray-700/50 hover:border-gray-600 transition-all duration-200 hover:shadow-lg">
                          <div className="flex items-start gap-4 flex-1">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 ${
                              sessionUser.is_admin
                                ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/30'
                                : 'bg-gradient-to-br from-orange-400 to-amber-500 text-white shadow-lg shadow-orange-500/30'
                            }`}>
                              {sessionUser.username.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-white font-semibold text-lg mb-1">{sessionUser.username}</p>
                              <div className="flex flex-wrap items-center gap-3 text-sm mb-2">
                                <span className={`font-medium ${
                                  sessionUser.is_admin ? 'text-amber-400' : 'text-orange-300'
                                }`}>
                                  {sessionUser.is_admin ? 'Administrator' : 'User'}
                                </span>
                                <span className="text-gray-600">•</span>
                                <span className="text-green-400 flex items-center gap-1">
                                  <Activity className="w-3.5 h-3.5" />
                                  Active Session
                                </span>
                              </div>
                              <div className="space-y-1.5 text-xs text-gray-400">
                                <div className="flex items-center gap-2">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span className="font-medium text-gray-300">Last Active:</span>
                                  <span>
                                    {new Date(session.last_active).toLocaleString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      second: '2-digit'
                                    })}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span className="font-medium text-gray-300">Session Started:</span>
                                  <span>
                                    {new Date(session.created_at).toLocaleString('en-US', {
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                </div>
                                {session.ip_address && (
                                  <div className="flex items-center gap-2">
                                    <Globe className="w-3.5 h-3.5" />
                                    <span className="font-medium text-gray-200">IP Address:</span>
                                    <span className="font-mono text-orange-400">{session.ip_address}</span>
                                  </div>
                                )}
                                {session.device_fingerprint && (
                                  <div className="flex items-center gap-2">
                                    <Shield className="w-3.5 h-3.5" />
                                    <span className="font-medium text-gray-200">Device Fingerprint:</span>
                                    <span className="font-mono text-orange-400 break-all">{session.device_fingerprint}</span>
                                  </div>
                                )}
                                {session.user_agent && (
                                  <div className="flex items-start gap-2 mt-2 pt-2 border-t border-gray-700/30">
                                    <span className="font-medium text-gray-200">Device:</span>
                                    <span className="flex-1 break-all">{session.user_agent}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ));
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
      </div>

      <CreateUserModal
        isOpen={isCreateUserModalOpen}
        onClose={() => setIsCreateUserModalOpen(false)}
        onCreateUser={handleCreateUser}
        domains={domains}
      />

      <EditUserModal
        isOpen={isEditUserModalOpen}
        onClose={() => {
          setIsEditUserModalOpen(false);
          setEditingUser(null);
        }}
        onUpdateUser={loadData}
        user={editingUser}
        domains={domains}
      />

      {showChangePassword && user && (
        <ChangePasswordModal
          userId={user.id}
          onClose={() => setShowChangePassword(false)}
        />
      )}
    </div>
  );
}