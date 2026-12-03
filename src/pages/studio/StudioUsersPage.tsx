import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type { AuthUser } from '../../types/auth';
import { buildStudioRequestHeaders } from '../../utils/studioLogic';
import { StudioShell } from '../../components/StudioShell';

const ROLE_ORDER_BADGES: {
  id: string;
  rank: string;
  label: string;
  summary: string;
}[] = [
  {
    id: 'superadmin',
    rank: '1st Role',
    label: 'Superadmin',
    summary: 'Full technical RBAC, system, user governance & all users’ data.',
  },
  {
    id: 'admin',
    rank: '2nd Role',
    label: 'Admin',
    summary: 'Manages users, accesses all users’ data, reviews & approves articles.',
  },
  {
    id: 'special-author',
    rank: '3rd Role',
    label: 'Senior Medical Author',
    summary: 'Publishes articles directly without review; own data only.',
  },
  {
    id: 'author',
    rank: '4th Role',
    label: 'Author',
    summary: 'Drafts & submits articles for review approval; own data only.',
  },
  {
    id: 'normal-user',
    rank: '5th Role',
    label: 'Reader',
    summary: 'Reads all published articles on portal & submits feedback/Q&A.',
  },
];

export function StudioUsersPage() {
  const { roles, session, activeRolePermissions, navigate } = usePortal();
  const { authUser, authToken, refreshAuthUser } = useAuthNotifications();

  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  // Admin/Superadmin primary-role account creation (inside Advanced Options)
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoleId, setNewRoleId] = useState('author');
  const [creatingUser, setCreatingUser] = useState(false);

  // Inline password update for existing accounts
  const [passwordTargetId, setPasswordTargetId] = useState<string | null>(null);
  const [nextUserPassword, setNextUserPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const actorRoleId = String(authUser?.roleId || session.roleId || '').toLowerCase();
  const isSuperadmin = actorRoleId === 'superadmin';

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/studio/users', {
        headers: buildStudioRequestHeaders({
          authToken,
          authUser,
          session,
          activeRolePermissions,
        }),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not load registered user accounts.');
        setUsers([]);
        return;
      }
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch {
      setError('Network error while loading user accounts.');
    } finally {
      setLoading(false);
    }
  }, [authToken, authUser, session, activeRolePermissions]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleAssignRole = async (targetUser: AuthUser, nextRoleId: string) => {
    if (nextRoleId === targetUser.roleId) return;
    const roleMeta = roles.find((r) => r.id === nextRoleId);
    setUpdatingUserId(targetUser.id);
    setError(null);
    setStatusMessage(null);

    try {
      const res = await fetch(`/api/studio/users/${encodeURIComponent(targetUser.id)}/role`, {
        method: 'PATCH',
        headers: buildStudioRequestHeaders({
          authToken,
          authUser,
          session,
          activeRolePermissions,
          json: true,
        }),
        body: JSON.stringify({
          roleId: nextRoleId,
          roleName: roleMeta?.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Failed to update user role.');
        return;
      }

      const updatedUser = data.user as AuthUser;
      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      setStatusMessage(
        `Updated ${updatedUser.fullName} to ${updatedUser.roleName}.`
      );
      if (authUser?.id === updatedUser.id) {
        await refreshAuthUser();
      }
    } catch {
      setError('Network error while updating user role.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleCreatePrimaryUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setError(null);
    setStatusMessage(null);
    const roleMeta = roles.find((r) => r.id === newRoleId);
    try {
      const res = await fetch('/api/studio/users', {
        method: 'POST',
        headers: buildStudioRequestHeaders({
          authToken,
          authUser,
          session,
          activeRolePermissions,
          json: true,
        }),
        body: JSON.stringify({
          fullName: newFullName,
          email: newEmail,
          password: newPassword,
          roleId: newRoleId,
          roleName: roleMeta?.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not create primary role account.');
        return;
      }
      const created = data.user as AuthUser;
      setUsers((prev) => [...prev, created]);
      setNewFullName('');
      setNewEmail('');
      setNewPassword('');
      setStatusMessage(
        `Created ${created.fullName} (${created.roleName}) with email & password sign-in.`
      );
    } catch {
      setError('Network error while creating primary role account.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleSaveUserPassword = async (targetUser: AuthUser) => {
    setSavingPassword(true);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/studio/users/${encodeURIComponent(targetUser.id)}/password`, {
        method: 'PATCH',
        headers: buildStudioRequestHeaders({
          authToken,
          authUser,
          session,
          activeRolePermissions,
          json: true,
        }),
        body: JSON.stringify({ password: nextUserPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not update login password.');
        return;
      }
      setPasswordTargetId(null);
      setNextUserPassword('');
      setStatusMessage(
        `Updated email/password sign-in credentials for ${targetUser.fullName}.`
      );
    } catch {
      setError('Network error while updating password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.roleId !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roleName.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const superadminCount = useMemo(
    () => users.filter((u) => u.roleId === 'superadmin').length,
    [users]
  );

  return (
    <StudioShell
      title="User Management & Role Assignment"
      subtitle="Admin & Superadmin workspace to manage accounts, assign roles, and enforce per-user workspace isolation"
      actions={
        <div className="flex items-center gap-2">
          {isSuperadmin && (
            <button
              type="button"
              onClick={() => navigate('/studio/roles')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/25 rounded-lg hover:border-[#064E3B]"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Technical RBAC Matrix</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:border-[#064E3B]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Collapsible 5-Role Hierarchy & Isolation Guide under Advanced Options */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={showAdvancedOptions}
            onClick={() => setShowAdvancedOptions((v) => !v)}
            className="w-full px-5 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-stone-900">
              <SlidersHorizontal className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              <span>Advanced Options</span>
              <span className="text-xs font-normal text-stone-500 hidden sm:inline">
                · 5-role hierarchy &amp; data isolation reference ({users.length} accounts)
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] whitespace-nowrap shrink-0">
              <span>{showAdvancedOptions ? 'Hide' : 'Show'}</span>
              {showAdvancedOptions ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {showAdvancedOptions && (
            <section className="p-4 sm:p-5 border-t border-stone-100 bg-[#F4FBF8]/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCog className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-stone-900">
                    5 Primary Portal &amp; Studio Roles
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-[#065F46] bg-[#ECFDF5] px-2.5 py-1 rounded-md">
                  Strict Data Isolation: Non-admin users only see their own data
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {ROLE_ORDER_BADGES.map((item) => {
                  const count = users.filter((u) => u.roleId === item.id).length;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-white border border-[#064E3B]/12 flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#064E3B] font-semibold">
                            {item.rank}
                          </span>
                          <span className="text-[11px] font-mono text-stone-600 tabular-nums">
                            {count}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-stone-900 mt-0.5">
                          {item.label}
                        </div>
                      </div>
                      <p className="text-[11px] text-stone-600 leading-snug">{item.summary}</p>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => void handleCreatePrimaryUser(e)}
                className="p-4 rounded-xl bg-white border border-stone-200 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                    <h3 className="text-xs font-semibold text-stone-900">
                      Create Primary Role / Admin Account (Email &amp; Password)
                    </h3>
                  </div>
                  <span className="text-[11px] text-stone-500">
                    Public registration is Gmail-only (Reader); provision staff &amp; Admins here
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="Full name (e.g. Dr. Nadia Rahman)"
                    className="min-h-[40px] px-3 py-2 text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                  />
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="staff@kumarsmed.com"
                    className="min-h-[40px] px-3 py-2 text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Login password (min 8 chars)"
                    className="min-h-[40px] px-3 py-2 text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                  />
                  <div className="flex gap-2">
                    <select
                      aria-label="Primary role for new account"
                      value={newRoleId}
                      onChange={(e) => setNewRoleId(e.target.value)}
                      className="flex-1 min-w-0 min-h-[40px] px-2.5 py-2 text-xs font-medium bg-[#F4FBF8] border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-[#064E3B]"
                    >
                      {roles.map((r) => {
                        const disabled = r.id === 'superadmin' && !isSuperadmin;
                        return (
                          <option key={r.id} value={r.id} disabled={disabled}>
                            {r.name}
                            {disabled ? ' (Superadmin Only)' : ''}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="submit"
                      disabled={creatingUser}
                      className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
                    >
                      {creatingUser ? 'Creating...' : 'Create'}
                    </button>
                  </div>
                </div>
              </form>
            </section>
          )}
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#10B981]/35 text-xs sm:text-sm text-[#065F46] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Search & Role Filter */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user name, email, or current role..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-xl text-sm text-stone-900 focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter users by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="min-h-[42px] px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-xl text-xs font-medium text-stone-800"
            >
              <option value="all">All Roles ({users.length})</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* User Accounts Table */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-stone-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-stone-900">
                Registered Accounts ({filteredUsers.length})
              </h2>
            </div>
            {!isSuperadmin && (
              <span className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md inline-flex items-center gap-1">
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Admin cannot modify or promote to Superadmin</span>
              </span>
            )}
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading SQLite user directory...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No user accounts match your current filter.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {filteredUsers.map((user) => {
                const isTargetSuperadmin = user.roleId === 'superadmin';
                const isLastSuperadmin = isTargetSuperadmin && superadminCount <= 1;
                const rowLocked = (!isSuperadmin && isTargetSuperadmin) || isLastSuperadmin;
                const isCurrentAuthUser = authUser?.id === user.id;

                return (
                  <div
                    key={user.id}
                    className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[#F4FBF8]/50 transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#064E3B] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {user.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-stone-900 truncate">
                            {user.fullName}
                          </span>
                          {isTargetSuperadmin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-900">
                              <Crown className="w-3 h-3" aria-hidden="true" />
                              <span>Superadmin</span>
                            </span>
                          )}
                          {isCurrentAuthUser && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-[#ECFDF5] text-[#065F46]">
                              You
                            </span>
                          )}
                          <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-stone-100 text-stone-600 uppercase">
                            {user.provider}
                          </span>
                        </div>
                        <div className="text-xs text-stone-500 truncate">{user.email}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <label className="sr-only" htmlFor={`role-select-${user.id}`}>
                        Assign role for {user.fullName}
                      </label>
                      <select
                        id={`role-select-${user.id}`}
                        disabled={rowLocked || updatingUserId === user.id}
                        value={user.roleId}
                        onChange={(e) => void handleAssignRole(user, e.target.value)}
                        className="min-h-[40px] px-3 py-1.5 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-900 disabled:bg-stone-100 disabled:text-stone-500 focus:outline-none focus:border-[#064E3B]"
                      >
                        {roles.map((r) => {
                          const disableSuperadminOption =
                            r.id === 'superadmin' && !isSuperadmin;
                          return (
                            <option
                              key={r.id}
                              value={r.id}
                              disabled={disableSuperadminOption}
                            >
                              {r.name}
                              {disableSuperadminOption ? ' (Superadmin Only)' : ''}
                            </option>
                          );
                        })}
                      </select>

                      {!(!isSuperadmin && isTargetSuperadmin) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (passwordTargetId === user.id) {
                              setPasswordTargetId(null);
                              setNextUserPassword('');
                            } else {
                              setPasswordTargetId(user.id);
                              setNextUserPassword('');
                            }
                          }}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 hover:border-[#064E3B] rounded-lg"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                          <span>Password</span>
                        </button>
                      )}

                      {updatingUserId === user.id && (
                        <span className="text-[11px] font-medium text-[#064E3B]">
                          Saving...
                        </span>
                      )}
                      {isLastSuperadmin && (
                        <span className="text-[11px] text-stone-400">
                          Primary Root Locked
                        </span>
                      )}
                    </div>

                    {passwordTargetId === user.id && (
                      <div className="w-full md:mt-2 pt-2.5 border-t border-stone-100 flex flex-wrap items-center gap-2">
                        <input
                          type="password"
                          minLength={8}
                          value={nextUserPassword}
                          onChange={(e) => setNextUserPassword(e.target.value)}
                          placeholder={`New login password for ${user.email} (min 8 chars)`}
                          className="flex-1 min-w-[220px] min-h-[38px] px-3 py-1.5 text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                        />
                        <button
                          type="button"
                          disabled={savingPassword || nextUserPassword.length < 8}
                          onClick={() => void handleSaveUserPassword(user)}
                          className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg"
                        >
                          {savingPassword ? 'Saving...' : 'Save Password'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordTargetId(null);
                            setNextUserPassword('');
                          }}
                          className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-stone-600 bg-white border border-stone-300 rounded-lg"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </StudioShell>
  );
}
