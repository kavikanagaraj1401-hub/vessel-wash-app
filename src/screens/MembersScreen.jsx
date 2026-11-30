import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { TextInput } from '../components/common/Inputs';
import {
  UserPlus,
  Edit2,
  UserX,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Users,
  Lock,
  ShieldCheck,
  ShieldAlert,
  Crown,
  KeyRound,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  Trash2,
  Search,
  X,
  Shield,
  User,
  MoreVertical,
} from 'lucide-react';
import {
  generateTemporaryPassword,
  generateDefaultUsername,
  getNextMemberSequence,
  isKavipriyan as isKavipriyanUtil,
  isSuryakumar,
} from '../logic/authUtils';
import { supabaseService } from '../services/supabaseService';

export function MembersScreen({
  members = [],
  queue = [],
  attendanceLogs = [],
  isAdmin = false,
  isPrimaryAdmin = false,
  adminUserIds = ['m1'],
  onToggleAdminRole,
  onAddMember,
  onEditMember,
  onToggleMemberStatus,
  onRemoveMember,
  onRefreshMembers,
}) {
  // Modal states
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModal, setEditModal] = useState({ isOpen: false, member: null });
  const [deactivateModal, setDeactivateModal] = useState({ isOpen: false, member: null });
  const [adminModal, setAdminModal] = useState({ isOpen: false, member: null, action: 'grant' });
  const [removeModal, setRemoveModal] = useState({ isOpen: false, member: null });

  // Credential Creation Modal state
  const [credentialModal, setCredentialModal] = useState({
    isOpen: false,
    member: null,
    step: 'form', // 'form' | 'success'
  });
  const [credEmail, setCredEmail] = useState('');
  const [credUsername, setCredUsername] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [showCredPassword, setShowCredPassword] = useState(false);
  const [credLoading, setCredLoading] = useState(false);
  const [credError, setCredError] = useState('');
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Admin Password Reset Modal state
  const [resetModal, setResetModal] = useState({
    isOpen: false,
    member: null,
    step: 'form', // 'form' | 'success'
  });
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [copiedReset, setCopiedReset] = useState(false);

  // Member card "More (...)" menu popover state
  const [openMenuMemberId, setOpenMenuMemberId] = useState(null);

  useEffect(() => {
    const handleDocClick = (e) => {
      if (!e.target.closest('.member-more-menu-container')) {
        setOpenMenuMemberId(null);
      }
    };
    if (openMenuMemberId) {
      document.addEventListener('mousedown', handleDocClick);
      document.addEventListener('touchstart', handleDocClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('touchstart', handleDocClick);
    };
  }, [openMenuMemberId]);

  // Live Member Login Status cache (loaded from database member_login_status view)
  const [loginStatusMap, setLoginStatusMap] = useState(new Map());

  const loadLoginStatus = useCallback(async () => {
    try {
      const rows = await supabaseService.fetchMemberLoginStatus();
      if (rows && rows.length > 0) {
        const map = new Map();
        rows.forEach((r) => {
          if (r.id) map.set(r.id, r);
          if (r.email) map.set(r.email.toLowerCase().trim(), r);
          if (r.full_name) map.set(r.full_name.toLowerCase().trim(), r);
        });
        setLoginStatusMap(map);
      }
    } catch (e) {
      console.warn('Could not load member_login_status:', e);
    }
  }, []);

  useEffect(() => {
    loadLoginStatus();
  }, [loadLoginStatus, members]);

  // Dynamic credential status resolver combining member props, member_login_status view, and canonical mapping
  const getMemberCredentialStatus = useCallback((member) => {
    if (!member) return { hasLogin: false, email: null };

    const cleanName = (member.name || '').toLowerCase().trim();
    const cleanEmail = (member.email || '').toLowerCase().trim();

    // Canonical active accounts for our in-house team
    const knownLogins = {
      kavipriyan: 'kavipriyan@vesselwash.app',
      marudhu: 'marudhu@vesselwash.app',
      perumal: 'perumal@vesselwash.app',
      ponneelan: 'ponneelan@vesselwash.app',
      suryakumar: 'suryakumar@vesselwash.app',
      arun: 'arun@vesselwash.app',
    };

    // Lookup in live member_login_status view
    const viewMatch =
      loginStatusMap.get(member.id) ||
      (cleanEmail ? loginStatusMap.get(cleanEmail) : null) ||
      (cleanName ? loginStatusMap.get(cleanName) : null);

    const hasViewLogin = viewMatch?.has_login_set === true || Boolean(viewMatch?.email);
    const viewEmail = viewMatch?.email || null;
    const knownEmail = knownLogins[cleanName] || null;

    const hasLogin =
      member.has_login_set === true ||
      hasViewLogin ||
      Boolean(cleanEmail && cleanEmail.includes('@')) ||
      Boolean(knownEmail);

    const resolvedEmail = member.email || viewEmail || knownEmail || null;

    return {
      hasLogin,
      email: resolvedEmail,
    };
  }, [loginStatusMap]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'active' | 'inactive' | 'admins'

  // Helpers to identify primary admin and delegated admins
  const isKavipriyan = (m) => !isSuryakumar(m) && isKavipriyanUtil(m);
  const isMemberAdmin = (m) =>
    !isSuryakumar(m) &&
    (isKavipriyan(m) || m?.role === 'primary_admin' || m?.role === 'admin' || (adminUserIds && adminUserIds.includes(m?.id)));

  // Add Member Form state
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newMemberType, setNewMemberType] = useState('permanent'); // 'permanent' | 'temporary'
  const [newRole, setNewRole] = useState('member'); // 'member' | 'admin'
  const [addCreateCredentials, setAddCreateCredentials] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addUsername, setAddUsername] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit Member Form state
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('member');
  const [editMemberType, setEditMemberType] = useState('permanent');
  const [editError, setEditError] = useState('');

  const handleOpenAdd = () => {
    const seq = getNextMemberSequence(members);
    setNewName('');
    setNewCode(seq.code);
    setNewMemberType('permanent');
    setNewRole('member');
    setAddCreateCredentials(false);
    setAddEmail('');
    setAddUsername('');
    setAddPassword(generateTemporaryPassword());
    setShowAddPassword(false);
    setFormError('');
    setAddModalOpen(true);
  };

  const handleNameChangeForAdd = (val) => {
    setNewName(val);
    const suggestedUser = generateDefaultUsername(val);
    setAddUsername(suggestedUser);
    setAddEmail(suggestedUser ? `${suggestedUser}@vesselwash.app` : '');
  };

  const handleSaveNewMember = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError('Member name is required.');
      return;
    }
    if (members.some((m) => m.name.toLowerCase() === trimmed.toLowerCase())) {
      setFormError('A member with this name already exists.');
      return;
    }

    if (addCreateCredentials) {
      const cleanEmail = addEmail.trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setFormError('Please enter a valid email address for login credentials.');
        return;
      }
      if (!addPassword || addPassword.length < 6) {
        setFormError('Temporary password must be at least 6 characters.');
        return;
      }
    }

    const seq = getNextMemberSequence(members);
    const assignedCode = newCode.trim() || seq.code;

    await onAddMember({
      name: trimmed,
      code: assignedCode,
      status: 'active',
      memberType: newMemberType,
    });

    const finalRole = isKavipriyan(trimmed) ? 'primary_admin' : (isSuryakumar(trimmed) ? 'member' : (isPrimaryAdmin && newRole === 'admin' ? 'admin' : 'member'));

    if (finalRole === 'admin' && onToggleAdminRole) {
      onToggleAdminRole(seq.id, 'admin');
    }

    if (addCreateCredentials) {
      try {
        await supabaseService.adminCreateUser({
          email: addEmail.trim().toLowerCase(),
          password: addPassword,
          fullName: trimmed,
          role: finalRole,
        });
        loadLoginStatus();
      } catch (err) {
        console.warn('Could not auto-create credentials during member addition:', err);
      }
    }

    setAddModalOpen(false);
  };

  const handleOpenEdit = (member) => {
    setEditModal({ isOpen: true, member });
    setEditName(member.name);
    setEditRole(isMemberAdmin(member) ? 'admin' : 'member');
    setEditMemberType(member.memberType || member.member_type || 'permanent');
    setEditError('');
  };

  const handleSaveEdit = () => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Member name cannot be empty.');
      return;
    }
    if (
      members.some(
        (m) => m.id !== editModal.member.id && m.name.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setEditError('Another member with this name already exists.');
      return;
    }

    onEditMember(editModal.member.id, trimmed, editMemberType);

    // If role changed in edit modal, trigger role update - restricted solely to Primary Admin (Kavipriyan) and never for Suryakumar
    if (isPrimaryAdmin && !isKavipriyan(editModal.member) && !isSuryakumar(editModal.member) && onToggleAdminRole) {
      const currentlyAdmin = isMemberAdmin(editModal.member);
      if (editRole === 'admin' && !currentlyAdmin) {
        onToggleAdminRole(editModal.member.id, 'admin');
      } else if (editRole === 'member' && currentlyAdmin) {
        onToggleAdminRole(editModal.member.id, 'member');
      }
    }

    setEditModal({ isOpen: false, member: null });
  };

  const handleConfirmDeactivate = () => {
    if (!deactivateModal.member) return;
    onToggleMemberStatus(deactivateModal.member.id);
    setDeactivateModal({ isOpen: false, member: null });
  };

  const handleOpenRemove = (member) => {
    if (isKavipriyan(member)) return;
    setRemoveModal({ isOpen: true, member });
  };

  const handleConfirmRemove = () => {
    if (!removeModal.member) return;
    if (onRemoveMember) {
      onRemoveMember(removeModal.member.id);
    }
    setRemoveModal({ isOpen: false, member: null });
  };

  const handleOpenCreateCredentials = (member) => {
    const credStatus = getMemberCredentialStatus(member);
    const resolvedMember = {
      ...member,
      email: member.email || credStatus.email,
    };
    const suggestedUsername = generateDefaultUsername(resolvedMember.name);
    const suggestedEmail = resolvedMember.email || `${suggestedUsername}@vesselwash.app`;
    const generatedPass = generateTemporaryPassword();

    setCredentialModal({
      isOpen: true,
      member: resolvedMember,
      step: 'form',
    });
    setCredEmail(suggestedEmail);
    setCredUsername(suggestedUsername);
    setCredPassword(generatedPass);
    setShowCredPassword(false);
    setCredError('');
    setCopiedCreds(false);
  };

  const handleSaveCredentials = async () => {
    const cleanEmail = credEmail.trim().toLowerCase();
    const cleanUsername = credUsername.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setCredError('Please enter a valid email address.');
      return;
    }
    if (!cleanUsername) {
      setCredError('Username (display name) is required.');
      return;
    }
    if (!credPassword || credPassword.length < 6) {
      setCredError('Password must be at least 6 characters.');
      return;
    }

    setCredLoading(true);
    setCredError('');

    try {
      const role = isMemberAdmin(credentialModal.member) ? 'admin' : 'member';
      const res = await supabaseService.createMemberCredentials({
        memberId: credentialModal.member.id,
        name: credentialModal.member.name,
        username: cleanUsername,
        email: cleanEmail,
        password: credPassword,
        role,
      });

      if (!res.success) {
        setCredError(res.error?.message || 'Failed to create member credentials.');
      } else {
        credentialModal.member.email = cleanEmail;
        credentialModal.member.has_login_set = true;
        // Instantly reflect in local loginStatusMap so UI updates without lag
        setLoginStatusMap((prev) => {
          const next = new Map(prev);
          const info = {
            id: credentialModal.member.id,
            full_name: credentialModal.member.name,
            email: cleanEmail,
            has_login_set: true,
            role,
          };
          if (credentialModal.member.id) next.set(credentialModal.member.id, info);
          next.set(cleanEmail, info);
          if (credentialModal.member.name) next.set(credentialModal.member.name.toLowerCase().trim(), info);
          return next;
        });
        if (onRefreshMembers) {
          await onRefreshMembers();
        }
        await loadLoginStatus();
        setCredentialModal((prev) => ({ ...prev, step: 'success' }));
      }
    } catch (err) {
      setCredError(err.message || 'An unexpected error occurred.');
    } finally {
      setCredLoading(false);
    }
  };

  const handleOpenResetPassword = (member) => {
    const credStatus = getMemberCredentialStatus(member);
    const resolvedMember = {
      ...member,
      email: member.email || credStatus.email,
    };
    const generatedPass = generateTemporaryPassword();
    setResetModal({
      isOpen: true,
      member: resolvedMember,
      step: 'form',
    });
    setResetPasswordVal(generatedPass);
    setShowResetPassword(false);
    setResetError('');
    setCopiedReset(false);
  };

  const handleSaveResetPassword = async () => {
    if (!resetPasswordVal || resetPasswordVal.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }

    setResetLoading(true);
    setResetError('');

    try {
      const role = isMemberAdmin(resetModal.member) ? 'admin' : 'member';
      const res = await supabaseService.adminResetMemberPassword({
        memberId: resetModal.member.id,
        email: resetModal.member.email,
        name: resetModal.member.name,
        newPassword: resetPasswordVal,
        role,
      });

      if (!res.success) {
        setResetError(res.error?.message || 'Failed to update password.');
      } else {
        resetModal.member.has_login_set = true;
        // Instantly reflect in local loginStatusMap so UI updates without lag
        setLoginStatusMap((prev) => {
          const next = new Map(prev);
          const info = {
            id: resetModal.member.id,
            full_name: resetModal.member.name,
            email: resetModal.member.email,
            has_login_set: true,
            role,
          };
          if (resetModal.member.id) next.set(resetModal.member.id, info);
          if (resetModal.member.email) next.set(resetModal.member.email.toLowerCase().trim(), info);
          if (resetModal.member.name) next.set(resetModal.member.name.toLowerCase().trim(), info);
          return next;
        });
        if (onRefreshMembers) {
          await onRefreshMembers();
        }
        await loadLoginStatus();
        setResetModal((prev) => ({ ...prev, step: 'success' }));
      }
    } catch (err) {
      setResetError(err.message || 'An unexpected error occurred.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleCopyCredentials = (username, email, password, setCopiedFn) => {
    const text = `Vessel Wash Login Credentials:\nUsername: ${username}\nEmail: ${email}\nPassword: ${password}\nLogin at: ${window.location.origin}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedFn(true);
        setTimeout(() => setCopiedFn(false), 3000);
      });
    }
  };

  // Deduplicate members list to guarantee UI never shows duplicate entries
  const deduplicatedMembersList = useMemo(() => {
    return supabaseService.deduplicateMembers(members);
  }, [members]);

  // Filtered members calculation
  const filteredMembers = useMemo(() => {
    return deduplicatedMembersList.filter((m) => {
      // 1. Tab filter
      if (activeFilter === 'active' && m.status !== 'active') return false;
      if (activeFilter === 'inactive' && m.status === 'active') return false;
      if (activeFilter === 'admins' && !isMemberAdmin(m)) return false;

      // 2. Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const credStatus = getMemberCredentialStatus(m);
        const matchesName = m.name?.toLowerCase().includes(query);
        const matchesCode = m.code?.toLowerCase().includes(query);
        const matchesEmail = (m.email || credStatus.email)?.toLowerCase().includes(query);
        return matchesName || matchesCode || matchesEmail;
      }

      return true;
    });
  }, [deduplicatedMembersList, activeFilter, searchQuery, adminUserIds, getMemberCredentialStatus]);

  const activeCount = deduplicatedMembersList.filter((m) => m.status === 'active').length;
  const inactiveCount = deduplicatedMembersList.length - activeCount;
  const adminCount = deduplicatedMembersList.filter((m) => isMemberAdmin(m)).length;

  return (
    <div className="space-y-4 pb-6 sm:pb-8 px-4 pt-2 max-w-4xl mx-auto">
      {/* 1. Header & Bento Summary Section */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#111214] dark:text-[#F5F5F7] leading-tight">
              Members
            </h1>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 tabular-nums">
              {deduplicatedMembersList.length} {deduplicatedMembersList.length === 1 ? 'Member' : 'Members'} &bull; Active Roster &amp; Roles
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <Button
                variant="primary"
                size="sm"
                icon={UserPlus}
                onClick={handleOpenAdd}
                className="shadow-2xs rounded-full"
              >
                Add Member
              </Button>
            ) : (
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-black/5 dark:bg-white/10 text-[#6E6E73] dark:text-[#8E8E93] border border-black/[0.07] dark:border-white/[0.08] cursor-not-allowed select-none"
                title="Only Administrator can add or edit members"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Admin Restricted</span>
              </div>
            )}
          </div>
        </div>

        {/* Bento Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <div className="bg-white dark:bg-[#141518] rounded-[20px] p-3.5 sm:p-4 border border-black/[0.07] dark:border-white/[0.08] shadow-2xs">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93] block">
              Active in Rotation
            </span>
            <div className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#111214] dark:text-[#F5F5F7] mt-1 tabular-nums">
              {activeCount}
            </div>
            <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 block">
              Members in wash roster
            </span>
          </div>

          <div className="bg-white dark:bg-[#141518] rounded-[20px] p-3.5 sm:p-4 border border-black/[0.07] dark:border-white/[0.08] shadow-2xs">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93] block">
              Inactive
            </span>
            <div className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#111214] dark:text-[#F5F5F7] mt-1 tabular-nums">
              {inactiveCount}
            </div>
            <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 block">
              Paused / on leave
            </span>
          </div>

          <div className="bg-white dark:bg-[#141518] rounded-[20px] p-3.5 sm:p-4 border border-black/[0.07] dark:border-white/[0.08] shadow-2xs">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93] block">
              Admins
            </span>
            <div className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#111214] dark:text-[#F5F5F7] mt-1 tabular-nums flex items-baseline gap-1.5">
              <span>{adminUserIds.length}</span>
              <span className="text-xs font-normal text-[#6E6E73] dark:text-[#8E8E93]">/ 2 max</span>
            </div>
            <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5 block truncate">
              Kavipriyan (Primary Admin)
            </span>
          </div>
        </div>
      </div>

      {/* Non-Admin Notice Banner */}
      {!isAdmin && (
        <div className="p-3.5 rounded-[16px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-[#111214] dark:text-[#F5F5F7] text-xs flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93] shrink-0" />
          <span className="leading-snug">
            <strong>View-Only Mode:</strong> Member additions, credential assignments, role delegation, and removal are restricted to <strong>Kavipriyan (Primary Admin)</strong>.
          </span>
        </div>
      )}

      {/* 2. Search & Tab Filter Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Search Bar */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93] absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, code (e.g. M1), or email..."
            className="w-full h-10 pl-10 pr-9 text-xs bg-white dark:bg-[#141518] rounded-full border border-black/[0.07] dark:border-white/[0.08] text-[#111214] dark:text-[#F5F5F7] placeholder-[#8E8E93] focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black/10 dark:focus:ring-white/10 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] p-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-[#EFEFF1] dark:bg-[#1C1D21] p-1 rounded-full border border-black/[0.07] dark:border-white/[0.08] overflow-x-auto scrollbar-none">
          {[
            { id: 'all', label: `All (${members.length})` },
            { id: 'active', label: `Active (${activeCount})` },
            { id: 'inactive', label: `Inactive (${inactiveCount})` },
            { id: 'admins', label: `Admins (${adminCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-full transition-all whitespace-nowrap cursor-pointer tabular-nums ${
                activeFilter === tab.id
                  ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] shadow-2xs'
                  : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Member Cards List */}
      {filteredMembers.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-[20px] border border-dashed border-black/[0.07] dark:border-white/[0.08] bg-white/50 dark:bg-[#141518]/50">
          <Users className="w-8 h-8 text-[#6E6E73] dark:text-[#8E8E93] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#111214] dark:text-[#F5F5F7]">No members match your criteria</p>
          <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `No results found for "${searchQuery}". Try a different name or clear the filter.`
              : 'There are no members listed under this filter.'}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
              }}
              className="mt-3 text-xs font-bold text-[#111214] dark:text-[#F5F5F7] hover:underline cursor-pointer"
            >
              Clear Search &amp; Filter
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMembers.map((member, index) => {
            const isActive = member.status === 'active';
            const isPrimary = isKavipriyan(member);
            const isThisAdmin = isMemberAdmin(member);
            const credStatus = getMemberCredentialStatus(member);
            const memberWithCreds = {
              ...member,
              email: member.email || credStatus.email,
            };
            const memberCode = member.code || `M${member.rotation_order || index + 1}`;

            return (
              <div
                key={member.id}
                className={`group rounded-[20px] border transition-all ${
                  isActive
                    ? 'bg-white dark:bg-[#141518] border-black/[0.07] dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/20 shadow-2xs hover:shadow-xs'
                    : 'bg-black/[0.02] dark:bg-white/[0.02] border-black/[0.05] dark:border-white/[0.05] opacity-75'
                }`}
              >
                <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  {/* Left: 1. Member ID, 2. Member Name, 3. Role Badge, 4. Member Active Status */}
                  <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                    {/* 1. Member ID Badge */}
                    <div
                      className={`w-10 h-10 rounded-[14px] flex items-center justify-center font-bold text-xs shrink-0 select-none tabular-nums ${
                        isPrimary || isThisAdmin
                          ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E]'
                          : isActive
                          ? 'bg-black/5 dark:bg-white/10 text-[#111214] dark:text-[#F5F5F7] border border-black/5 dark:border-white/5'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] text-[#6E6E73] dark:text-[#8E8E93] border border-black/[0.05] dark:border-white/[0.05]'
                      }`}
                      title={`Member ID: ${memberCode}`}
                    >
                      {memberCode}
                    </div>

                    {/* 2. Member Name, 3. Role Badge, 4. Active Status Indicator */}
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <h3 className="text-sm font-bold text-[#111214] dark:text-[#F5F5F7] truncate max-w-[140px] sm:max-w-[200px]">
                        {member.name}
                      </h3>

                      {/* 3. Role Badge */}
                      {isPrimary ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] inline-flex items-center gap-1 shadow-2xs shrink-0">
                          <Crown className="w-3 h-3 fill-current" />
                          Primary Admin
                        </span>
                      ) : isThisAdmin ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/10 text-[#111214] dark:bg-white/15 dark:text-[#F5F5F7] inline-flex items-center gap-1 shrink-0">
                          <ShieldCheck className="w-3 h-3 text-[#111214] dark:text-[#F5F5F7]" />
                          Admin
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 text-[#6E6E73] dark:text-[#8E8E93] border border-black/[0.05] dark:border-white/[0.05] shrink-0">
                          Member
                        </span>
                      )}

                      {/* Temporary Member Badge */}
                      {(member.memberType === 'temporary' || member.member_type === 'temporary') && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[#111214] dark:text-[#F5F5F7] border border-black/10 dark:border-white/10 inline-flex items-center gap-1 shrink-0">
                          <Sparkles className="w-2.5 h-2.5" />
                          Temporary
                        </span>
                      )}

                      {/* 4. Active Status Indicator */}
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1.5 shrink-0 ${
                          isActive
                            ? 'bg-black/5 dark:bg-white/10 text-[#111214] dark:text-[#F5F5F7] border border-black/10 dark:border-white/15'
                            : 'bg-black/[0.03] dark:bg-white/[0.05] text-[#6E6E73] dark:text-[#8E8E93] border border-black/[0.05] dark:border-white/[0.05]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-[#111214] dark:bg-white' : 'bg-[#6E6E73] dark:bg-[#8E8E93]'
                          }`}
                        />
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  {/* Right: Clean, Structured Action Toolbar with 2 Main Actions + "More" Menu */}
                  <div className="flex items-center gap-1.5 shrink-0 justify-end flex-wrap sm:flex-nowrap pt-1 sm:pt-0 border-t sm:border-t-0 border-black/[0.05] dark:border-white/[0.05]">
                    {isAdmin && (
                      <>
                        {/* 1. Primary Action: Credentials ("Generate" / "Update") */}
                        {!credStatus.hasLogin ? (
                          <button
                            type="button"
                            onClick={() => handleOpenCreateCredentials(memberWithCreds)}
                            className="h-8 px-3 text-xs font-semibold text-white bg-[#111214] hover:bg-black dark:bg-white dark:text-[#0B0C0E] dark:hover:bg-[#E5E5EA] rounded-full transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active-scale shrink-0 whitespace-nowrap"
                            title="Generate credentials for new user"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Generate</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenResetPassword(memberWithCreds)}
                            className="h-8 px-3 text-xs font-semibold text-white bg-[#111214] hover:bg-black dark:bg-white dark:text-[#0B0C0E] dark:hover:bg-[#E5E5EA] rounded-full transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active-scale shrink-0 whitespace-nowrap"
                            title="Update credentials for existing user"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Update</span>
                          </button>
                        )}

                        {/* 2. Primary Action: Edit Member */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(member)}
                          className="h-8 px-3 rounded-full border border-black/[0.07] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#1C1D21] text-[#111214] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0 text-xs font-semibold flex items-center gap-1.5 active-scale"
                          title="Edit member"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {/* 3. More Menu Dropdown (...) Container */}
                        <div className="relative member-more-menu-container">
                          <button
                            type="button"
                            onClick={() => setOpenMenuMemberId(openMenuMemberId === member.id ? null : member.id)}
                            className="w-8 h-8 flex items-center justify-center rounded-full border border-black/[0.07] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#1C1D21] text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0 active-scale"
                            title="More actions"
                            aria-label="More actions"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {/* Dropdown Menu */}
                          {openMenuMemberId === member.id && (
                            <div className="absolute right-0 top-full mt-1.5 w-52 rounded-2xl bg-white dark:bg-[#141518] border border-black/[0.08] dark:border-white/[0.1] shadow-xl p-1.5 z-40 animate-fadeIn space-y-0.5">
                              {/* Admin Management Option */}
                              {isPrimary ? (
                                <div
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#8E8E93] dark:text-[#636366] cursor-not-allowed opacity-60 rounded-xl"
                                  title="Primary Admin (Permanent)"
                                >
                                  <Crown className="w-4 h-4 text-[#111214] dark:text-[#F5F5F7] fill-current" />
                                  <span>Primary Admin</span>
                                </div>
                              ) : isSuryakumar(member) ? (
                                <div
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#8E8E93] dark:text-[#636366] cursor-not-allowed opacity-60 rounded-xl"
                                  title="Suryakumar is designated as a standard Member (Admin promotion restricted)"
                                >
                                  <Shield className="w-4 h-4 text-[#8E8E93] dark:text-[#636366]" />
                                  <span>Standard Member</span>
                                </div>
                              ) : !isPrimaryAdmin ? (
                                <div
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#8E8E93] dark:text-[#636366] cursor-not-allowed opacity-60 rounded-xl"
                                  title="Only Primary Admin (Kavipriyan) can manage admin roles"
                                >
                                  <Shield className="w-4 h-4 text-[#8E8E93] dark:text-[#636366]" />
                                  <span>Admin Restricted</span>
                                </div>
                              ) : isThisAdmin ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuMemberId(null);
                                    setAdminModal({
                                      isOpen: true,
                                      member,
                                      action: 'revoke',
                                    });
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#111214] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors cursor-pointer text-left"
                                >
                                  <ShieldAlert className="w-4 h-4" />
                                  <span>Remove Co-Admin</span>
                                </button>
                              ) : adminUserIds.length >= 2 ? (
                                <div
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#8E8E93] dark:text-[#636366] cursor-not-allowed opacity-60 rounded-xl"
                                  title="Max 2 Admins reached"
                                >
                                  <ShieldCheck className="w-4 h-4" />
                                  <span>Max Admins (2/2)</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuMemberId(null);
                                    setAdminModal({
                                      isOpen: true,
                                      member,
                                      action: 'grant',
                                    });
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#111214] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors cursor-pointer text-left"
                                >
                                  <Shield className="w-4 h-4" />
                                  <span>Make Co-Admin</span>
                                </button>
                              )}

                              {/* Toggle Active / Inactive Option */}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuMemberId(null);
                                  setDeactivateModal({ isOpen: true, member });
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#111214] dark:text-[#F5F5F7] hover:bg-black/5 dark:hover:bg-white/10 rounded-xl transition-colors cursor-pointer text-left"
                              >
                                {isActive ? (
                                  <>
                                    <UserX className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93]" />
                                    <span>Mark Inactive</span>
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93]" />
                                    <span>Mark Active</span>
                                  </>
                                )}
                              </button>

                              <div className="border-t border-black/[0.06] dark:border-white/[0.06] my-1" />

                              {/* Delete Option */}
                              {!isPrimary ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuMemberId(null);
                                    handleOpenRemove(member);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-colors cursor-pointer text-left"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span>Delete Member</span>
                                </button>
                              ) : (
                                <div
                                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#8E8E93] dark:text-[#636366] cursor-not-allowed opacity-40 rounded-xl"
                                  title="Primary Admin cannot be deleted"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span>Admin Protected</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALS                                                                    */}
      {/* ========================================================================= */}

      {/* 1. ADD MEMBER MODAL (Modernized, Uncluttered & Structured) */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Member"
        subtitle="Configure member profile, rotation assignment, and login credentials"
        className="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button variant="secondary" size="sm" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" icon={UserPlus} onClick={handleSaveNewMember}>
              Save Member
            </Button>
          </div>
        }
      >
        <div className="space-y-4 p-1">
          {formError && (
            <div className="p-3.5 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs flex items-start gap-2.5 shadow-2xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#111214] dark:text-[#F5F5F7]" />
              <span className="font-medium text-[#111214] dark:text-[#F5F5F7]">{formError}</span>
            </div>
          )}

          {/* Sequential ID preview banner */}
          <div className="p-3.5 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[12px] bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] font-bold flex items-center justify-center text-xs shadow-2xs tabular-nums">
                {newCode || 'M?'}
              </div>
              <div>
                <span className="text-[10px] font-bold text-[#6E6E73] dark:text-[#8E8E93] uppercase tracking-wider block">
                  Automatic Rotation Tag
                </span>
                <span className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] tabular-nums">
                  Sequential Code: {newCode || 'Auto'}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[#111214] dark:text-[#F5F5F7] border border-black/10 dark:border-white/15">
              New Member
            </span>
          </div>

          {/* Member Name Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] flex items-center gap-1">
              <span>Member Full Name</span>
              <span className="text-[#6E6E73] dark:text-[#8E8E93]">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={newName}
              onChange={(e) => handleNameChangeForAdd(e.target.value)}
              placeholder="e.g. Arun Kumar"
              className="w-full h-11 px-3.5 text-xs bg-[#F5F5F7] dark:bg-[#141518] text-[#111214] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] rounded-[14px] border border-black/[0.07] dark:border-white/[0.08] outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black/10 dark:focus:ring-white/10 transition-all font-medium"
            />
          </div>

          {/* Member Type: Temporary vs Permanent Segmented Cards */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">
              Rotation Assignment Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Permanent Member Card */}
              <button
                type="button"
                onClick={() => setNewMemberType('permanent')}
                className={`p-3 rounded-[14px] border text-left transition-all cursor-pointer relative ${
                  newMemberType === 'permanent'
                    ? 'bg-white dark:bg-[#1C1D21] border-black dark:border-white ring-1 ring-black/10 dark:ring-white/15 shadow-2xs'
                    : 'bg-[#F5F5F7] dark:bg-[#141518] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-[#111214] dark:text-[#F5F5F7]">
                    <Users className="w-3.5 h-3.5 text-[#111214] dark:text-[#F5F5F7]" />
                    <span>Permanent</span>
                  </div>
                  {newMemberType === 'permanent' && (
                    <span className="w-2 h-2 rounded-full bg-[#111214] dark:bg-white" />
                  )}
                </div>
                <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] leading-snug">
                  Joins regular vessel wash rotation schedule at the end of queue.
                </p>
              </button>

              {/* Temporary Member Card */}
              <button
                type="button"
                onClick={() => setNewMemberType('temporary')}
                className={`p-3 rounded-[14px] border text-left transition-all cursor-pointer relative ${
                  newMemberType === 'temporary'
                    ? 'bg-white dark:bg-[#1C1D21] border-black dark:border-white ring-1 ring-black/10 dark:ring-white/15 shadow-2xs'
                    : 'bg-[#F5F5F7] dark:bg-[#141518] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-[#111214] dark:text-[#F5F5F7]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Temporary</span>
                  </div>
                  {newMemberType === 'temporary' && (
                    <span className="w-2 h-2 rounded-full bg-[#111214] dark:bg-white" />
                  )}
                </div>
                <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] leading-snug">
                  Assigned as vessel washer for any date marked present in attendance.
                </p>
              </button>
            </div>
          </div>

          {/* Account Role Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">
              Account Role
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewRole('member')}
                className={`py-2 px-3 rounded-full text-xs font-bold border transition-all text-center cursor-pointer ${
                  newRole === 'member'
                    ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] border-transparent shadow-2xs'
                    : 'bg-[#F5F5F7] dark:bg-[#141518] text-[#6E6E73] dark:text-[#8E8E93] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                Standard Member
              </button>
              <button
                type="button"
                disabled={!isPrimaryAdmin || adminUserIds.length >= 2 || isSuryakumar(newName)}
                onClick={() => setNewRole('admin')}
                className={`py-2 px-3 rounded-full text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  !isPrimaryAdmin || adminUserIds.length >= 2 || isSuryakumar(newName)
                    ? 'opacity-40 cursor-not-allowed bg-[#F5F5F7] dark:bg-[#141518] text-[#8E8E93] border-black/[0.07] dark:border-white/[0.08]'
                    : newRole === 'admin'
                    ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] border-transparent shadow-2xs'
                    : 'bg-[#F5F5F7] dark:bg-[#141518] text-[#6E6E73] dark:text-[#8E8E93] border-black/[0.07] dark:border-white/[0.08] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
                title={
                  !isPrimaryAdmin
                    ? 'Only Primary Administrator (Kavipriyan) can designate admins'
                    : isSuryakumar(newName)
                    ? 'Suryakumar cannot be designated as Admin'
                    : adminUserIds.length >= 2
                    ? 'Max 2 admins reached'
                    : 'Designate as Co-Admin'
                }
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Co-Admin {adminUserIds.length >= 2 ? '(Limit reached)' : ''}</span>
              </button>
            </div>
          </div>

          {/* Inline Credential Setup Section */}
          <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">
                  Assign Login Credentials
                </span>
                <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                  Optional: Register Supabase Auth account immediately
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={addCreateCredentials}
                onClick={() => setAddCreateCredentials(!addCreateCredentials)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  addCreateCredentials ? 'bg-[#111214] dark:bg-white' : 'bg-black/10 dark:bg-white/15'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[#0B0C0E] shadow-xs transition duration-200 ease-in-out ${
                    addCreateCredentials ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {addCreateCredentials && (
              <div className="p-3.5 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] space-y-3 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#6E6E73] dark:text-[#8E8E93]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={addEmail}
                      onChange={(e) => setAddEmail(e.target.value)}
                      placeholder="name@vesselwash.app"
                      className="w-full h-10 px-3 text-xs bg-white dark:bg-[#1C1D21] text-[#111214] dark:text-[#F5F5F7] rounded-[12px] border border-black/[0.07] dark:border-white/[0.08] outline-none focus:border-black dark:focus:border-white font-medium"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#6E6E73] dark:text-[#8E8E93]">
                      Default Username
                    </label>
                    <input
                      type="text"
                      value={addUsername}
                      onChange={(e) => setAddUsername(e.target.value)}
                      placeholder="e.g. arun"
                      className="w-full h-10 px-3 text-xs bg-white dark:bg-[#1C1D21] text-[#111214] dark:text-[#F5F5F7] rounded-[12px] border border-black/[0.07] dark:border-white/[0.08] outline-none focus:border-black dark:focus:border-white font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#6E6E73] dark:text-[#8E8E93]">
                      Temporary Password (min 6 chars)
                    </label>
                    <button
                      type="button"
                      onClick={() => setAddPassword(generateTemporaryPassword())}
                      className="text-[10px] font-bold text-[#111214] dark:text-[#F5F5F7] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Randomize</span>
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showAddPassword ? 'text' : 'password'}
                      value={addPassword}
                      onChange={(e) => setAddPassword(e.target.value)}
                      placeholder="Temporary password"
                      className="w-full h-10 px-3 pr-10 text-xs font-mono font-semibold bg-white dark:bg-[#1C1D21] text-[#111214] dark:text-[#F5F5F7] rounded-[12px] border border-black/[0.07] dark:border-white/[0.08] outline-none focus:border-black dark:focus:border-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAddPassword(!showAddPassword)}
                      className="absolute right-3 top-2.5 text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] cursor-pointer"
                    >
                      {showAddPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* 2. EDIT MEMBER MODAL */}
      <Modal
        isOpen={editModal.isOpen}
        onClose={() => setEditModal({ isOpen: false, member: null })}
        title="Edit Member"
        subtitle="Name changes propagate across past attendance records and future rotations."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditModal({ isOpen: false, member: null })}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveEdit}>
              Update Details
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <TextInput
            label="Member Full Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            error={editError}
            required
            autoFocus
          />

          {editModal.member && isKavipriyan(editModal.member) ? (
            <div className="p-3 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-[#111214] dark:text-[#F5F5F7] font-semibold flex items-center gap-2">
              <Crown className="w-4 h-4 fill-current" />
              <span>Primary Administrator (Permanent Role)</span>
            </div>
          ) : editModal.member && isSuryakumar(editModal.member) ? (
            <div className="p-3 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs text-[#6E6E73] dark:text-[#8E8E93] font-semibold flex items-center gap-2">
              <User className="w-4 h-4 text-[#111214] dark:text-[#F5F5F7]" />
              <span>Standard Member (Permanent in Rotation)</span>
            </div>
          ) : !isPrimaryAdmin ? (
            <div className="p-3 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs text-[#6E6E73] dark:text-[#8E8E93] font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#8E8E93]" />
              <span>Role: {isMemberAdmin(editModal.member) ? 'Admin' : 'Member'} (Role changes restricted to Primary Admin)</span>
            </div>
          ) : (
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">Account Role</label>
              <div className="flex p-1 bg-[#EFEFF1] dark:bg-[#1C1D21] rounded-full border border-black/[0.07] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setEditRole('member')}
                  className={`flex-1 py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    editRole === 'member'
                      ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <span>Member</span>
                </button>
                <button
                  type="button"
                  disabled={!isMemberAdmin(editModal.member) && adminUserIds.length >= 2}
                  onClick={() => setEditRole('admin')}
                  className={`flex-1 py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    !isMemberAdmin(editModal.member) && adminUserIds.length >= 2
                      ? 'opacity-40 cursor-not-allowed text-[#8E8E93]'
                      : editRole === 'admin'
                      ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Admin</span>
                </button>
              </div>
              <p className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93]">
                Admins have full access to manage members and timetable rules. Members have daily
                attendance entry.
              </p>
            </div>
          )}

          {/* Member Type: Permanent vs Temporary */}
          {editModal.member && !isKavipriyan(editModal.member) && (
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">
                Member Type
              </label>
              <div className="flex p-1 bg-[#EFEFF1] dark:bg-[#1C1D21] rounded-full border border-black/[0.07] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setEditMemberType('permanent')}
                  className={`flex-1 py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    editMemberType === 'permanent'
                      ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <span>Permanent</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditMemberType('temporary')}
                  className={`flex-1 py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    editMemberType === 'temporary'
                      ? 'bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] shadow-2xs'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Temporary</span>
                </button>
              </div>
              <p className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93]">
                {editMemberType === 'permanent'
                  ? 'Permanent member: Follows regular rotation schedule at the end of the queue.'
                  : 'Temporary member: Whenever marked present in attendance, automatically assigned as the vessel washer for that present date.'}
              </p>
            </div>
          )}
        </div>
      </Modal>

      {/* 3. DEACTIVATE / REACTIVATE MODAL */}
      <Modal
        isOpen={deactivateModal.isOpen}
        onClose={() => setDeactivateModal({ isOpen: false, member: null })}
        title={
          deactivateModal.member?.status === 'active'
            ? 'Deactivate Member?'
            : 'Reactivate Member?'
        }
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeactivateModal({ isOpen: false, member: null })}
            >
              Cancel
            </Button>
            <Button
              variant={deactivateModal.member?.status === 'active' ? 'destructive' : 'primary'}
              size="sm"
              onClick={handleConfirmDeactivate}
            >
              {deactivateModal.member?.status === 'active' ? 'Deactivate' : 'Reactivate'}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs">
          <AlertTriangle className="w-5 h-5 text-[#111214] dark:text-[#F5F5F7] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#111214] dark:text-[#F5F5F7] text-sm">
              {deactivateModal.member?.name} ({deactivateModal.member?.code})
            </p>
            {deactivateModal.member?.status === 'active' ? (
              <p className="text-[#6E6E73] dark:text-[#8E8E93] leading-relaxed">
                Deactivating removes this member from future washing rotations. Their past attendance
                logs and history remain safely recorded.
              </p>
            ) : (
              <p className="text-[#6E6E73] dark:text-[#8E8E93] leading-relaxed">
                Reactivating returns this member to the active rotation queue following standard rotation
                priority.
              </p>
            )}
          </div>
        </div>
      </Modal>

      {/* 4. ADMIN ROLE CONFIRMATION MODAL */}
      <Modal
        isOpen={adminModal.isOpen}
        onClose={() => setAdminModal({ isOpen: false, member: null, action: 'grant' })}
        title={
          adminModal.action === 'grant'
            ? 'Designate as Co-Administrator?'
            : 'Revoke Admin Privileges?'
        }
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAdminModal({ isOpen: false, member: null, action: 'grant' })}
            >
              Cancel
            </Button>
            <Button
              variant={adminModal.action === 'grant' ? 'primary' : 'destructive'}
              size="sm"
              onClick={() => {
                if (adminModal.member && onToggleAdminRole) {
                  if (!isPrimaryAdmin) {
                    alert('Only the Primary Administrator (Kavipriyan) can grant or revoke admin privileges.');
                    setAdminModal({ isOpen: false, member: null, action: 'grant' });
                    return;
                  }
                  if (adminModal.action === 'grant' && isSuryakumar(adminModal.member)) {
                    alert('Suryakumar is designated as a standard Member and cannot be promoted to Admin.');
                    setAdminModal({ isOpen: false, member: null, action: 'grant' });
                    return;
                  }
                  onToggleAdminRole(
                    adminModal.member.id,
                    adminModal.action === 'grant' ? 'admin' : 'member'
                  );
                }
                setAdminModal({ isOpen: false, member: null, action: 'grant' });
              }}
            >
              {adminModal.action === 'grant' ? 'Confirm Make Admin' : 'Change to Member'}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs">
          {adminModal.action === 'grant' ? (
            <ShieldCheck className="w-5 h-5 text-[#111214] dark:text-[#F5F5F7] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-[#111214] dark:text-[#F5F5F7] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-bold text-[#111214] dark:text-[#F5F5F7] text-sm">
              {adminModal.member?.name} ({adminModal.member?.code})
            </p>
            {adminModal.action === 'grant' ? (
              <p className="text-[#6E6E73] dark:text-[#8E8E93] leading-relaxed">
                This member will be granted Co-Admin permissions (maximum 2 admins). They will be able to
                manage members, attendance, rosters, and timetable settings.
              </p>
            ) : (
              <p className="text-[#6E6E73] dark:text-[#8E8E93] leading-relaxed">
                Revoke administrator privileges from {adminModal.member?.name}? They will return to
                standard member access.
              </p>
            )}
          </div>
        </div>
      </Modal>

      {/* 5. REMOVE MEMBER CONFIRMATION MODAL */}
      <Modal
        isOpen={removeModal.isOpen}
        onClose={() => setRemoveModal({ isOpen: false, member: null })}
        title="Remove Member from Roster?"
        subtitle="This action will remove the member from active queue and future rotations."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRemoveModal({ isOpen: false, member: null })}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={Trash2}
              onClick={handleConfirmRemove}
            >
              Remove Member
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-[#111214] dark:text-[#F5F5F7]">
            <Trash2 className="w-5 h-5 shrink-0 mt-0.5 text-[#111214] dark:text-[#F5F5F7]" />
            <div className="space-y-1">
              <p className="font-bold text-sm">
                Remove {removeModal.member?.name} ({removeModal.member?.code})
              </p>
              <p className="leading-relaxed opacity-90 text-[#6E6E73] dark:text-[#8E8E93]">
                Are you sure you want to permanently remove this member from the roster and rotation queue?
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs space-y-2 text-[#6E6E73] dark:text-[#8E8E93]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#6E6E73] dark:text-[#8E8E93]">Attendance Records:</span>
              <span className="font-bold text-[#111214] dark:text-[#F5F5F7]">Preserved in history</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#6E6E73] dark:text-[#8E8E93]">Future Rotations:</span>
              <span className="font-bold text-[#111214] dark:text-[#F5F5F7]">Excluded immediately</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#6E6E73] dark:text-[#8E8E93]">Database Sync:</span>
              <span className="font-bold text-[#111214] dark:text-[#F5F5F7]">Deleted from Supabase members</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* 6. ADMIN CREATE CREDENTIALS MODAL */}
      <Modal
        isOpen={credentialModal.isOpen}
        onClose={() => setCredentialModal({ isOpen: false, member: null, step: 'form' })}
        title={
          credentialModal.step === 'form'
            ? (!credentialModal.member?.email ? 'Assign Login Credentials' : 'Update Credentials')
            : (!credentialModal.member?.email ? 'Credentials Assigned Successfully!' : 'Credentials Updated Successfully!')
        }
        subtitle={
          credentialModal.step === 'form'
            ? (!credentialModal.member?.email
                ? `Register Supabase Auth login credentials for existing member ${credentialModal.member?.name}.`
                : `Update login credentials for existing member ${credentialModal.member?.name}.`)
            : `Provide these login credentials to ${credentialModal.member?.name}.`
        }
        footer={
          credentialModal.step === 'form' ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCredentialModal({ isOpen: false, member: null, step: 'form' })}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={credLoading}
                onClick={handleSaveCredentials}
              >
                {!credentialModal.member?.email ? 'Assign Credentials' : 'Update Credentials'}
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCredentialModal({ isOpen: false, member: null, step: 'form' })}
            >
              Done
            </Button>
          )
        }
      >
        {credentialModal.step === 'form' ? (
          <div className="space-y-3.5 p-0.5">
            {credError && (
              <div className="p-3 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-[#111214] dark:text-[#F5F5F7] text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{credError}</span>
              </div>
            )}

            <div className="p-3 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[12px] bg-[#111214] text-white dark:bg-white dark:text-[#0B0C0E] font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs tabular-nums">
                {credentialModal.member?.code || 'M'}
              </div>
              <div>
                <strong className="text-[#111214] dark:text-[#F5F5F7] text-xs block">
                  {credentialModal.member?.name}
                </strong>
                <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                  Role: {isMemberAdmin(credentialModal.member) ? '👑 Admin' : 'Standard Member'}
                </span>
              </div>
            </div>

            <TextInput
              label="Member Email Address"
              value={credEmail}
              onChange={(e) => setCredEmail(e.target.value)}
              placeholder="name@example.com"
              required
              helperText="The email address used to authenticate and link with Supabase Auth"
            />

            <TextInput
              label="Default Username"
              value={credUsername}
              onChange={(e) => setCredUsername(e.target.value)}
              placeholder="e.g. arun"
              required
              helperText="Members can log in using either this username or their email"
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">
                  Temporary Password
                </label>
                <button
                  type="button"
                  onClick={() => setCredPassword(generateTemporaryPassword())}
                  className="text-[11px] font-bold text-[#111214] dark:text-[#F5F5F7] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[#111214] dark:text-[#F5F5F7]" />
                  <span>Generate Random</span>
                </button>
              </div>

              <div className="relative">
                <input
                  type={showCredPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={credPassword}
                  onChange={(e) => setCredPassword(e.target.value)}
                  placeholder="Enter or generate temporary password"
                  className="w-full h-10 px-3 pr-10 text-xs font-mono font-semibold bg-white dark:bg-[#1C1D21] rounded-[12px] border border-black/[0.07] dark:border-white/[0.08] text-[#111214] dark:text-[#F5F5F7] focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black/10 dark:focus:ring-white/10"
                />
                <button
                  type="button"
                  onClick={() => setShowCredPassword(!showCredPassword)}
                  className="absolute right-3 top-2.5 text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] cursor-pointer"
                  tabIndex={-1}
                >
                  {showCredPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93]">
                Temporary password for first login (min 6 characters).
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-0.5">
            <div className="p-3.5 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-[#111214] dark:text-[#F5F5F7] space-y-1 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#111214] dark:text-[#F5F5F7]" />
                Account Created in Supabase Auth
              </span>
              <p className="text-[11px] opacity-90 leading-snug text-[#6E6E73] dark:text-[#8E8E93]">
                Credentials have been registered. The member can now log in using either their username or
                email.
              </p>
            </div>

            <div className="p-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] space-y-2.5 text-xs font-mono">
              <div className="flex items-center justify-between pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">Member:</span>
                <strong className="text-[#111214] dark:text-[#F5F5F7] font-sans">{credentialModal.member?.name}</strong>
              </div>
              <div className="flex items-center justify-between pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">Username:</span>
                <span className="font-bold text-[#111214] dark:text-[#F5F5F7]">{credUsername}</span>
              </div>
              <div className="flex items-center justify-between pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">Email:</span>
                <span className="text-[#111214] dark:text-[#F5F5F7]">{credEmail}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">Temporary Password:</span>
                <span className="font-bold text-[#111214] dark:text-[#F5F5F7] bg-white dark:bg-[#1C1D21] px-2 py-0.5 rounded-lg border border-black/[0.07] dark:border-white/[0.08]">
                  {credPassword}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleCopyCredentials(credUsername, credEmail, credPassword, setCopiedCreds)
              }
              className="w-full py-2.5 px-4 rounded-full bg-[#111214] hover:bg-black dark:bg-white dark:text-[#0B0C0E] dark:hover:bg-[#E5E5EA] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {copiedCreds ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCreds ? 'Credentials Copied to Clipboard!' : 'Copy Credentials'}</span>
            </button>
          </div>
        )}
      </Modal>

      {/* 7. ADMIN RESET PASSWORD MODAL */}
      <Modal
        isOpen={resetModal.isOpen}
        onClose={() => setResetModal({ isOpen: false, member: null, step: 'form' })}
        title={
          resetModal.step === 'form' ? 'Admin Password Update' : 'Password Updated Successfully!'
        }
        subtitle={
          resetModal.step === 'form'
            ? `Update password or set temporary password for ${resetModal.member?.name}.`
            : `Provide the new password to ${resetModal.member?.name}.`
        }
        footer={
          resetModal.step === 'form' ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setResetModal({ isOpen: false, member: null, step: 'form' })}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={resetLoading}
                onClick={handleSaveResetPassword}
              >
                Update Password
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setResetModal({ isOpen: false, member: null, step: 'form' })}
            >
              Done
            </Button>
          )
        }
      >
        {resetModal.step === 'form' ? (
          <div className="space-y-3.5 p-0.5">
            {resetError && (
              <div className="p-3 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-[#111214] dark:text-[#F5F5F7] text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#111214] dark:text-[#F5F5F7]" />
                <span>{resetError}</span>
              </div>
            )}

            <div className="p-3 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] text-xs space-y-1">
              <span className="font-bold text-[#111214] dark:text-[#F5F5F7] block">{resetModal.member?.name}</span>
              <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] font-mono block">
                {resetModal.member?.email}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#111214] dark:text-[#F5F5F7] block">
                  New Password
                </label>
                <button
                  type="button"
                  onClick={() => setResetPasswordVal(generateTemporaryPassword())}
                  className="text-[11px] font-bold text-[#111214] dark:text-[#F5F5F7] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[#111214] dark:text-[#F5F5F7]" />
                  <span>Generate Random</span>
                </button>
              </div>

              <div className="relative">
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full h-10 px-3 pr-10 text-xs font-mono font-semibold bg-white dark:bg-[#1C1D21] rounded-[12px] border border-black/[0.07] dark:border-white/[0.08] text-[#111214] dark:text-[#F5F5F7] focus:outline-none focus:border-black dark:focus:border-white focus:ring-1 focus:ring-black/10 dark:focus:ring-white/10"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword(!showResetPassword)}
                  className="absolute right-3 top-2.5 text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111214] dark:hover:text-[#F5F5F7] cursor-pointer"
                  tabIndex={-1}
                >
                  {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-[#6E6E73] dark:text-[#8E8E93]">
                Admin override: Immediately updates authentication password in Supabase Auth.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 p-0.5">
            <div className="p-3.5 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-[#111214] dark:text-[#F5F5F7] space-y-1 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#111214] dark:text-[#F5F5F7]" />
                Password Reset Successfully
              </span>
              <p className="text-[11px] opacity-90 leading-snug text-[#6E6E73] dark:text-[#8E8E93]">
                The password for {resetModal.member?.name} has been updated. Provide the new password
                below.
              </p>
            </div>

            <div className="p-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#141518] border border-black/[0.07] dark:border-white/[0.08] space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">Member:</span>
                <strong className="text-[#111214] dark:text-[#F5F5F7] font-sans">{resetModal.member?.name}</strong>
              </div>
              <div className="flex items-center justify-between pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">Email:</span>
                <span className="text-[#111214] dark:text-[#F5F5F7]">{resetModal.member?.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6E6E73] dark:text-[#8E8E93] font-sans text-[11px]">New Password:</span>
                <span className="font-bold text-[#111214] dark:text-[#F5F5F7] bg-white dark:bg-[#1C1D21] px-2 py-0.5 rounded-lg border border-black/[0.07] dark:border-white/[0.08]">
                  {resetPasswordVal}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleCopyCredentials(
                  resetModal.member?.name,
                  resetModal.member?.email,
                  resetPasswordVal,
                  setCopiedReset
                )
              }
              className="w-full py-2.5 px-4 rounded-full bg-[#111214] hover:bg-black dark:bg-white dark:text-[#0B0C0E] dark:hover:bg-[#E5E5EA] text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {copiedReset ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedReset ? 'New Password Copied!' : 'Copy New Password'}</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
