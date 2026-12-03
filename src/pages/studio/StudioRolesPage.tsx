import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Lock, Plus, Shield, SlidersHorizontal, Trash2, XCircle } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import type { StudioModuleId, SystemPermission } from '../../types/portal';
import {
  STUDIO_MODULES,
  SYSTEM_PERMISSIONS,
  canAccessStudioModule,
} from '../../utils/studioLogic';
import { StudioShell } from '../../components/StudioShell';

export function StudioRolesPage() {
  const {
    roles,
    hasPermission,
    createCustomRole,
    toggleRolePermission,
    deleteCustomRole,
    navigate,
  } = usePortal();

  const canManageRoles = hasPermission('manage_roles');
  const canManageUsers = hasPermission('manage_users');

  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<SystemPermission[]>([
    'view_dashboard',
    'edit_any_article',
    'review_approve_article',
  ]);

  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<'all' | StudioModuleId>('all');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;
    createCustomRole({
      name: roleName.trim(),
      description: roleDesc.trim(),
      permissions: selectedPerms,
    });
    setRoleName('');
    setRoleDesc('');
    setSelectedPerms(['view_dashboard', 'edit_any_article', 'review_approve_article']);
  };

  const filteredRoles = useMemo(
    () =>
      selectedRoleFilter === 'all'
        ? roles
        : roles.filter((r) => r.id === selectedRoleFilter),
    [roles, selectedRoleFilter]
  );

  const visiblePermissions = useMemo(
    () =>
      selectedModuleFilter === 'all'
        ? SYSTEM_PERMISSIONS
        : SYSTEM_PERMISSIONS.filter((p) => p.moduleId === selectedModuleFilter),
    [selectedModuleFilter]
  );

  const visibleModules = useMemo(
    () =>
      selectedModuleFilter === 'all'
        ? STUDIO_MODULES
        : STUDIO_MODULES.filter((m) => m.id === selectedModuleFilter),
    [selectedModuleFilter]
  );

  return (
    <StudioShell
      title="Dynamic RBAC Roles & Module Permissions"
      subtitle={`5 protected primary roles plus custom roles mapped to ${STUDIO_MODULES.length} Studio modules and ${SYSTEM_PERMISSIONS.length} enforced permissions`}
      actions={
        canManageUsers ? (
          <button
            type="button"
            onClick={() => navigate('/studio/users')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
          >
            <span>Open User Management</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {!canManageRoles && (
          <div className="p-4 rounded-xl bg-[#FEF3C7] border border-[#FCD34D] text-xs sm:text-sm text-[#92400E]">
            You are viewing technical RBAC configuration in read-only mode. Only{' '}
            <strong>Superadmin</strong> can edit technical permissions or create custom roles.
          </div>
        )}

        {/* Collapsible Advanced Options: Create Custom Role & Granular Matrix */}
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
                · {canManageRoles ? 'Create custom role & edit granular permissions' : 'Inspect granular permission toggles'}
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

          {showAdvancedOptions && canManageRoles && (
            <form
              onSubmit={handleCreate}
              className="p-5 sm:p-6 border-t border-stone-100 bg-[#F4FBF8]/50 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                <h2 className="text-lg font-editorial font-medium text-stone-900">
                  Create Custom Workspace Role
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Custom Role Name
                  </label>
                  <input
                    type="text"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    placeholder="e.g., Medical Illustrator or Clinic Receptionist"
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Role Purpose
                  </label>
                  <input
                    type="text"
                    value={roleDesc}
                    onChange={(e) => setRoleDesc(e.target.value)}
                    placeholder="Short description of editorial or clinical duties..."
                    className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-stone-700 mb-2">
                  Assign Module &amp; Action Permissions ({SYSTEM_PERMISSIONS.length} System Permissions)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {SYSTEM_PERMISSIONS.map((perm) => {
                    const checked = selectedPerms.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className="flex items-start gap-2 px-3 py-2 rounded-lg bg-white border border-stone-200 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedPerms((prev) =>
                              checked
                                ? prev.filter((p) => p !== perm.key)
                                : [...prev, perm.key]
                            )
                          }
                          className="accent-[#064E3B] w-3.5 h-3.5 mt-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-stone-900 font-medium">{perm.label}</div>
                          <div className="text-[11px] text-stone-500">{perm.moduleLabel}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create Custom Role</span>
              </button>
            </form>
          )}
        </div>

        {/* Role & Module Filter Bar */}
        <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">
              Module Access &amp; Permission Matrix
            </h2>
            <p className="text-xs text-stone-500">
              Users can only view and open Studio modules marked Accessible for their role.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by role"
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className="px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs font-medium text-stone-800"
            >
              <option value="all">All Roles ({roles.length})</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by module"
              value={selectedModuleFilter}
              onChange={(e) =>
                setSelectedModuleFilter(e.target.value as 'all' | StudioModuleId)
              }
              className="px-3 py-2 bg-[#F4FBF8] border border-stone-300 rounded-lg text-xs font-medium text-stone-800"
            >
              <option value="all">All Modules ({STUDIO_MODULES.length})</option>
              {STUDIO_MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Roles List, Module Access Summary & Permission Toggles */}
        <div className="space-y-4">
          {filteredRoles.map((role) => {
            const roleHasPerm = (perm: SystemPermission) => role.permissions.includes(perm);
            return (
              <section
                key={role.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-editorial font-medium text-stone-900">
                        {role.name}
                      </h3>
                      {role.isPrimaryLocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded bg-[#ECFDF5] text-stone-700">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Protected Primary Role</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-[#ECFDF5] text-[#065F46]">
                          Custom Role
                        </span>
                      )}
                      <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-stone-100 text-stone-700 tabular-nums">
                        {role.permissions.length}/{SYSTEM_PERMISSIONS.length} permissions
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-stone-600">{role.description}</p>
                  </div>

                  {!role.isPrimaryLocked && canManageRoles && (
                    <button
                      type="button"
                      onClick={() => deleteCustomRole(role.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete Role</span>
                    </button>
                  )}
                </div>

                {/* Live Module Visibility Summary */}
                <div className="pt-2 border-t border-stone-100 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Module Navigation &amp; Route Access
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {visibleModules.map((mod) => {
                      const accessible = canAccessStudioModule(mod.id, roleHasPerm);
                      return (
                        <div
                          key={mod.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                            accessible
                              ? 'bg-[#ECFDF5]/80 border-[#10B981]/35 text-[#064E3B]'
                              : 'bg-stone-50 border-stone-200 text-stone-400'
                          }`}
                        >
                          <span className="truncate font-medium">{mod.label}</span>
                          {accessible ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#059669] shrink-0"
                              aria-label="Accessible"
                            />
                          ) : (
                            <XCircle
                              className="w-3.5 h-3.5 text-[#DC2626]/70 shrink-0"
                              aria-label="Blocked"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Granular Permission Toggles (Revealed in Advanced Options) */}
                {showAdvancedOptions && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-stone-100">
                    {visiblePermissions.map((perm) => {
                      const active = role.permissions.includes(perm.key);
                      const disabled = !canManageRoles || role.id === 'superadmin';
                      return (
                        <label
                          key={perm.key}
                          className={`flex items-start gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                            active
                              ? 'bg-[#ECFDF5] border-[#064E3B]/30 text-stone-900 font-medium'
                              : 'bg-white border-stone-200 text-stone-500'
                          } ${disabled ? 'opacity-75 cursor-default' : 'cursor-pointer'}`}
                        >
                          <input
                            type="checkbox"
                            disabled={disabled}
                            checked={active}
                            onChange={() => toggleRolePermission(role.id, perm.key)}
                            className="accent-[#064E3B] w-3.5 h-3.5 mt-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="truncate">{perm.label}</div>
                            <div className="text-[10px] text-stone-400 font-normal truncate">
                              {perm.moduleLabel}
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </StudioShell>
  );
}
