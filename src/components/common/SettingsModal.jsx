import React, { useState, useRef, useEffect } from 'react';
import { Button } from './Button';
import {
  RotateCcw,
  Info,
  Check,
  ShieldAlert,
  Sparkles,
  Lock,
  FileSpreadsheet,
  Users,
  Repeat,
  Upload,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronLeft,
  X,
  Menu,
  Database,
  Copy,
  LogOut,
  Activity,
  Sun,
  Moon,
  History,
  Bell,
  MessageCircle,
  MessageSquare,
} from 'lucide-react';
import { parseExcelTimetable } from '../../logic/excelImporter';
import { MembersScreen } from '../../screens/MembersScreen';
import { RotationScreen } from '../../screens/RotationScreen';
import { ActivityScreen } from '../../screens/ActivityScreen';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  isSupabaseConfigured,
} from '../../services/supabaseClient';
import { getTodayDateStr } from '../../logic/dateUtils';
import { useTheme } from '../../context/ThemeContext';
import { notificationService } from '../../services/notificationService';

export function SettingsModal({
  isOpen,
  onClose,
  onTabChange,
  isAdmin = false,
  isPrimaryAdmin = false,
  userName = 'Kavipriyan',
  userEmail = '',
  onSignOut,
  members = [],
  queue = [],
  attendanceLogs = [],
  computedDays = [],
  todayDateStr = getTodayDateStr(),
  adminUserIds = ['m5'],
  onToggleAdminRole,
  onAddMember,
  onEditMember,
  onToggleMemberStatus,
  onRemoveMember,
  onRefreshMembers,
  onImportExcel,
  onResetData,
  activityLogs = [],
  onClearLogs,
}) {
  const { theme, isDark, toggleTheme } = useTheme();

  // WhatsApp-style navigation view: null = WhatsApp list; 'members' | 'activity' | 'rules' | 'excel' | 'history'
  const [currentView, setCurrentView] = useState(null);
  const [rulesSubTab, setRulesSubTab] = useState('rules'); // 'rules' | 'schedule'
  const [resetConfirm, setResetConfirm] = useState(false);
  const [hourlyNotifEnabled, setHourlyNotifEnabled] = useState(() => notificationService.isHourlyEnabled());
  const [notifPermission, setNotifPermission] = useState(() => notificationService.getPermissionStatus());

  useEffect(() => {
    if (isOpen) {
      setHourlyNotifEnabled(notificationService.isHourlyEnabled());
      setNotifPermission(notificationService.getPermissionStatus());
    }
  }, [isOpen]);

  // If user selects history in menu, cleanly route to the locked shell history tab so header & navbar remain visible
  useEffect(() => {
    if (currentView === 'history') {
      onClose();
      if (onTabChange) onTabChange('history');
      setCurrentView(null);
    }
  }, [currentView, onClose, onTabChange]);

  // If user is not admin and tries to access excel, keep on main menu
  useEffect(() => {
    if (!isAdmin && currentView === 'excel') {
      setCurrentView(null);
    }
  }, [isAdmin, currentView]);

  // Reset to root menu whenever modal closes
  useEffect(() => {
    if (!isOpen) {
      setCurrentView(null);
      setResetConfirm(false);
    }
  }, [isOpen]);

  // Excel Upload states
  const [uploadStatus, setUploadStatus] = useState('idle'); // 'idle' | 'parsing' | 'preview' | 'success' | 'error'
  const [parsedData, setParsedData] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  // Supabase Cloud Configuration states
  const [supabaseConfig, setSupabaseConfig] = useState(() => getSupabaseConfig());
  const [dbUrl, setDbUrl] = useState(supabaseConfig.url || '');
  const [dbKey, setDbKey] = useState(supabaseConfig.key || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSaveCredentials = () => {
    saveSupabaseConfig(dbUrl, dbKey);
    setSavedSuccess(true);
    setTimeout(() => {
      window.location.reload();
    }, 700);
  };

  const handleCopySql = () => {
    const sql = `-- 1. MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.members (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    rotation_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. APPLICATION_SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.application_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ATTENDANCE_HISTORY TABLE
CREATE TABLE IF NOT EXISTS public.attendance_history (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    meal TEXT NOT NULL,
    is_provided BOOLEAN NOT NULL DEFAULT FALSE,
    eaters JSONB NOT NULL DEFAULT '[]'::jsonb,
    washers_count INTEGER NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. WASHER_ACTIVITY TABLE
CREATE TABLE IF NOT EXISTS public.washer_activity (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    meal TEXT NOT NULL,
    assigned_washer_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    assigned_washer_names JSONB NOT NULL DEFAULT '[]'::jsonb,
    next_washer_id TEXT,
    next_washer_name TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- REALTIME REPLICATION (SAFE)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'members') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.members;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'application_settings') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.application_settings;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'attendance_history') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_history;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'washer_activity') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.washer_activity;
  END IF;
END $$;

-- ROW LEVEL SECURITY (RLS) POLICIES
-- NOTE: Disabling RLS on members table prevents 42P17 infinite recursion errors from legacy recursive subqueries
ALTER TABLE public.members DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.washer_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous read access on members" ON public.members;
DROP POLICY IF EXISTS "Allow anonymous write access on members" ON public.members;
CREATE POLICY "Allow anonymous read access on members" ON public.members FOR SELECT USING (true);
CREATE POLICY "Allow anonymous write access on members" ON public.members FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow anonymous read access on application_settings" ON public.application_settings;
DROP POLICY IF EXISTS "Allow anonymous write access on application_settings" ON public.application_settings;
CREATE POLICY "Allow anonymous read access on application_settings" ON public.application_settings FOR SELECT USING (true);
CREATE POLICY "Allow anonymous write access on application_settings" ON public.application_settings FOR ALL USING (true);

-- ATTENDANCE_HISTORY RLS POLICIES (All authenticated members can read)
DROP POLICY IF EXISTS "Allow authenticated read access on attendance_history" ON public.attendance_history;
CREATE POLICY "Allow authenticated read access on attendance_history" ON public.attendance_history FOR SELECT TO authenticated USING (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Allow anonymous read access on attendance_history" ON public.attendance_history;
CREATE POLICY "Allow anonymous read access on attendance_history" ON public.attendance_history FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anonymous write access on attendance_history" ON public.attendance_history;
CREATE POLICY "Allow anonymous write access on attendance_history" ON public.attendance_history FOR ALL USING (true);

-- WASHER_ACTIVITY RLS POLICIES (All authenticated members can read)
DROP POLICY IF EXISTS "Allow authenticated read access on washer_activity" ON public.washer_activity;
CREATE POLICY "Allow authenticated read access on washer_activity" ON public.washer_activity FOR SELECT TO authenticated USING (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Allow anonymous read access on washer_activity" ON public.washer_activity;
CREATE POLICY "Allow anonymous read access on washer_activity" ON public.washer_activity FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow anonymous write access on washer_activity" ON public.washer_activity;
CREATE POLICY "Allow anonymous write access on washer_activity" ON public.washer_activity FOR ALL USING (true);

-- 5. RPC FUNCTION: create_member_credential (Admin Member Credential Creation)
CREATE OR REPLACE FUNCTION public.create_member_credential(
    member_id TEXT,
    member_email TEXT,
    member_password TEXT,
    member_role TEXT DEFAULT 'member'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_user_id UUID;
BEGIN
    SELECT id INTO new_user_id FROM auth.users WHERE email = LOWER(TRIM(member_email));
    
    IF new_user_id IS NULL THEN
        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            gen_random_uuid(),
            'authenticated',
            'authenticated',
            LOWER(TRIM(member_email)),
            crypt(member_password, gen_salt('bf')),
            NOW(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object('role', member_role),
            NOW(),
            NOW()
        )
        RETURNING id INTO new_user_id;
    ELSE
        UPDATE auth.users
        SET encrypted_password = crypt(member_password, gen_salt('bf')),
            updated_at = NOW()
        WHERE id = new_user_id;
    END IF;

    UPDATE public.members
    SET email = LOWER(TRIM(member_email)),
        role = member_role,
        updated_at = NOW()
    WHERE id = member_id OR LOWER(TRIM(email)) = LOWER(TRIM(member_email));

    RETURN jsonb_build_object('success', true, 'user_id', new_user_id);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- 6. RPC FUNCTION: admin_reset_member_password (Admin-Only Password Reset)
CREATE OR REPLACE FUNCTION public.admin_reset_member_password(
    target_email TEXT,
    new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE auth.users
    SET encrypted_password = crypt(new_password, gen_salt('bf')),
        updated_at = NOW()
    WHERE LOWER(TRIM(email)) = LOWER(TRIM(target_email));

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'User not found in authentication system');
    END IF;

    RETURN jsonb_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- 7. RPC FUNCTION: admin_create_member_auth (Admin Member Auth & Pre-Confirmed Password Creation)
CREATE OR REPLACE FUNCTION public.admin_create_member_auth(
    target_email TEXT,
    target_password TEXT,
    target_name TEXT DEFAULT '',
    target_role TEXT DEFAULT 'member'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_user_id UUID;
    clean_email TEXT;
BEGIN
    clean_email := LOWER(TRIM(target_email));
    SELECT id INTO new_user_id FROM auth.users WHERE LOWER(TRIM(email)) = clean_email;
    
    IF new_user_id IS NULL THEN
        new_user_id := gen_random_uuid();
        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            new_user_id,
            'authenticated',
            'authenticated',
            clean_email,
            crypt(target_password, gen_salt('bf')),
            NOW(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object('role', target_role, 'full_name', target_name, 'username', target_name),
            NOW(),
            NOW()
        );
    ELSE
        UPDATE auth.users
        SET encrypted_password = crypt(target_password, gen_salt('bf')),
            email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
            raw_user_meta_data = jsonb_build_object('role', target_role, 'full_name', target_name, 'username', target_name),
            updated_at = NOW()
        WHERE id = new_user_id;
    END IF;

    UPDATE public.members
    SET email = clean_email,
        role = target_role,
        is_active = true,
        updated_at = NOW()
    WHERE LOWER(TRIM(email)) = clean_email
       OR (target_name <> '' AND LOWER(TRIM(full_name)) = LOWER(TRIM(target_name)));

    RETURN jsonb_build_object(
        'status', 'success',
        'message', 'Member credential created and validated successfully.',
        'user_id', new_user_id
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('status', 'error', 'message', SQLERRM);
END;
$$;

-- 8. RPC FUNCTION: get_all_members (Safe member query bypassing RLS)
CREATE OR REPLACE FUNCTION public.get_all_members()
RETURNS SETOF public.members
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT * FROM public.members ORDER BY rotation_order ASC;
$$;`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(sql).then(() => {
        setCopiedSql(true);
        setTimeout(() => setCopiedSql(false), 2500);
      });
    }
  };

  // Lock background scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleReset = () => {
    onResetData();
    setResetConfirm(false);
    onClose();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadStatus('parsing');
    setUploadError('');

    try {
      const result = await parseExcelTimetable(file, members);
      setParsedData(result);
      setUploadStatus('preview');
    } catch (err) {
      console.error('Failed to parse Excel:', err);
      setUploadError(err.message || 'Failed to read the Excel file. Please ensure it is a valid timetable file.');
      setUploadStatus('error');
    }
  };

  const handleApplyExcel = () => {
    if (!parsedData || !onImportExcel) return;
    onImportExcel(parsedData);
    setUploadStatus('success');
    setTimeout(() => {
      onClose();
      setUploadStatus('idle');
      setParsedData(null);
    }, 1500);
  };

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden transition-all duration-300 ${
        isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-in-out ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Side Slide Drawer Container (Sliding in from the right) */}
      <div className="fixed inset-y-0 right-0 max-w-full flex justify-end">
        <div
          className={`w-screen max-w-[450px] bg-[#F2F1ED] dark:bg-[#0B0C0E] text-[#111216] dark:text-[#F5F6F8] h-full shadow-[0_20px_50px_rgba(0,0,0,0.5)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)] flex flex-col border-l border-black/[0.08] dark:border-white/[0.08] transition-transform duration-300 ease-out transform ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          {currentView === null ? (
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#101216] shrink-0">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.png"
                  alt="Vessel Wash Logo"
                  className="w-8 h-8 rounded-xl object-cover border border-black/[0.08] dark:border-white/[0.08] shadow-2xs flex-shrink-0"
                />
                <div>
                  <h3 className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight">Menu &amp; Settings</h3>
                  <p className="text-[11px] text-[#555962] dark:text-[#989CA6]">Members, activity, rules &amp; sync</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-[#555962] dark:text-[#989CA6] hover:text-[#111216] dark:hover:text-[#F5F6F8] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between px-4 py-3 border-b border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#101216] shrink-0">
              <button
                type="button"
                onClick={() => setCurrentView(null)}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#555962] dark:text-[#989CA6] hover:text-[#111216] dark:hover:text-[#F5F6F8] px-2.5 py-1.5 -ml-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <h3 className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8]">
                {currentView === 'members' && 'Application Members'}
                {currentView === 'activity' && 'Activity Logs'}
                {currentView === 'rules' && 'Rotation Rules'}
                {currentView === 'excel' && 'Excel Sync'}
              </h3>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-[#555962] dark:text-[#989CA6] hover:text-[#111216] dark:hover:text-[#F5F6F8] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                title="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Drawer Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 text-[#111216] dark:text-[#F5F6F8]">
            {/* When at root: Show Account card + WhatsApp-style list */}
            {currentView === null && (
              <>
                {/* Active User Account Banner in Drawer */}
                <div className="p-3.5 rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        isAdmin
                          ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-[0_2px_4px_rgba(245,192,66,0.3)]'
                          : 'bg-[#EAE8E2] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08]'
                      }`}
                    >
                      {isAdmin ? '👑' : (userName.charAt(0) || 'U')}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-[#111216] dark:text-[#F5F6F8] truncate">{userName}</span>
                        {isAdmin ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-2xs inline-flex items-center gap-1">
                            Admin
                          </span>
                        ) : (
                          <span className="text-[9px] font-medium px-2 py-0.5 rounded-full bg-[#EAE8E2] dark:bg-[#1B1E24] text-[#555962] dark:text-[#989CA6] border border-black/[0.08] dark:border-white/[0.08]">
                            Member
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#555962] dark:text-[#989CA6] block truncate">
                        {userEmail || 'Active session'}
                      </span>
                    </div>
                  </div>

                  {onSignOut && (
                    <button
                      type="button"
                      onClick={async () => {
                        onClose();
                        await onSignOut();
                      }}
                      className="px-3 py-1.5 rounded-full text-[11px] font-semibold text-[#111216] dark:text-[#F5F6F8] bg-black/[0.04] dark:bg-[#1B1E24] hover:bg-black/[0.08] dark:hover:bg-[#222630] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.15] shadow-xs dark:shadow-[0_2px_4px_rgba(0,0,0,0.4)] transition-colors flex items-center gap-1.5 active-scale flex-shrink-0 cursor-pointer"
                      title="Log Out"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log Out</span>
                    </button>
                  )}
                </div>

                {/* Section Title */}
                <div className="pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#555962] dark:text-[#989CA6] px-1">
                    Settings &amp; Management
                  </span>
                </div>

                {/* WhatsApp-Style Vertical List */}
                <div className="bg-white dark:bg-[#15171C] rounded-[20px] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] divide-y divide-black/[0.06] dark:divide-white/[0.06] overflow-hidden">
                  {/* 1. Members */}
                  <button
                    type="button"
                    onClick={() => setCurrentView('members')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F5C042]/15 text-[#F5C042] flex items-center justify-center shrink-0 border border-[#F5C042]/30 group-hover:scale-105 transition-transform">
                        <Users className="w-5 h-5 text-[#F5C042]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                          Members
                        </span>
                        <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                          Manage member roster, passwords &amp; admin roles
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#555962] dark:text-[#989CA6] group-hover:text-[#F5C042] shrink-0 ml-2" />
                  </button>

                  {/* 2. Activity */}
                  <button
                    type="button"
                    onClick={() => setCurrentView('activity')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08] group-hover:scale-105 transition-transform">
                        <Activity className="w-5 h-5 text-[#555962] dark:text-[#989CA6]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                          Activity
                        </span>
                        <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                          Live audit log of wash assignments, duties &amp; marks
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#555962] dark:text-[#989CA6] group-hover:text-[#111216] dark:group-hover:text-[#F5F6F8] shrink-0 ml-2" />
                  </button>

                  {/* 3. Wash History */}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onTabChange) onTabChange('history');
                    }}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08] group-hover:scale-105 transition-transform">
                        <History className="w-5 h-5 text-[#555962] dark:text-[#989CA6]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                          Wash History
                        </span>
                        <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                          Date-by-date vessel washing timeline &amp; duty audit
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#555962] dark:text-[#989CA6] group-hover:text-[#111216] dark:group-hover:text-[#F5F6F8] shrink-0 ml-2" />
                  </button>

                  {/* 4. Rotation rules */}
                  <button
                    type="button"
                    onClick={() => setCurrentView('rules')}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08] group-hover:scale-105 transition-transform">
                        <Repeat className="w-5 h-5 text-[#555962] dark:text-[#989CA6]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                          Rotation rules
                        </span>
                        <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                          FIFO queue rules, database sync &amp; engine logic
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#555962] dark:text-[#989CA6] group-hover:text-[#111216] dark:group-hover:text-[#F5F6F8] shrink-0 ml-2" />
                  </button>

                  {/* 5. Excel sync (RBAC restricted to Admin) */}
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => {
                      if (isAdmin) setCurrentView('excel');
                    }}
                    className={`w-full flex items-center justify-between p-3.5 text-left transition-colors group ${
                      isAdmin
                        ? 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] cursor-pointer'
                        : 'opacity-50 cursor-not-allowed bg-black/[0.02] dark:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08] group-hover:scale-105 transition-transform">
                        <FileSpreadsheet className="w-5 h-5 text-[#555962] dark:text-[#989CA6]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight">
                            Excel sync
                          </span>
                          {!isAdmin && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-black/10 dark:bg-white/10 text-[#555962] dark:text-[#989CA6] text-[9px] font-bold">
                              <Lock className="w-2.5 h-2.5" />
                              Admin Only
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                          Upload timetable file &amp; sync historical attendance
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 ml-2">
                      {isAdmin ? (
                        <ChevronRight className="w-4 h-4 text-[#555962] dark:text-[#989CA6] group-hover:text-[#111216] dark:group-hover:text-[#F5F6F8]" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#555962] dark:text-[#989CA6]" />
                      )}
                    </div>
                  </button>

                  {/* 6. Appearance Theme Switcher */}
                  <div
                    onClick={toggleTheme}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08] group-hover:scale-105 transition-transform">
                        {isDark ? <Sun className="w-5 h-5 text-[#F5C042]" /> : <Moon className="w-5 h-5 text-blue-500" />}
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                          Appearance
                        </span>
                        <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                          {isDark ? 'Currently in 3D Dark Mode' : 'Currently in Light Mode'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-black/[0.04] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08] shadow-2xs">
                      {isDark ? 'Dark' : 'Light'}
                    </span>
                  </div>

                  {/* 7. Hourly Push Notifications + Free WhatsApp / SMS Share */}
                  <div className="w-full p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08]">
                          <Bell className="w-5 h-5 text-[#555962] dark:text-[#989CA6]" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                            Hourly Push Alerts
                          </span>
                          <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                            {notifPermission === 'granted'
                              ? (hourlyNotifEnabled ? 'Sending reminder every 1 hour' : 'Hourly reminders paused')
                              : notifPermission === 'denied'
                              ? 'Blocked in browser settings'
                              : 'Tap Enable to allow push alerts'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {notifPermission !== 'granted' ? (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await notificationService.requestPermission();
                              setNotifPermission(res);
                            }}
                            className="px-2.5 py-1 text-xs font-bold rounded-full bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-2xs cursor-pointer"
                          >
                            Enable
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                notificationService.triggerHourlyReminder({ isTest: true });
                              }}
                              className="px-2 py-1 text-[11px] font-semibold rounded-full bg-black/[0.04] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08] hover:border-black/30 dark:hover:border-white/30 cursor-pointer"
                            >
                              Test
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = !hourlyNotifEnabled;
                                notificationService.setHourlyEnabled(next);
                                setHourlyNotifEnabled(next);
                              }}
                              className={`px-2.5 py-1 text-xs font-bold rounded-full border shadow-2xs cursor-pointer transition-colors ${
                                hourlyNotifEnabled
                                  ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80'
                                  : 'bg-black/[0.04] dark:bg-[#1B1E24] text-[#555962] dark:text-[#989CA6] border-black/[0.08] dark:border-white/[0.08]'
                              }`}
                            >
                              {hourlyNotifEnabled ? 'ON' : 'OFF'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Free WhatsApp & SMS Notification Quick-Send */}
                    {(() => {
                      const hour = new Date().getHours();
                      const meal = hour >= 6 && hour < 16 ? 'lunch' : 'dinner';
                      const todayComputed = (computedDays || []).find(d => d?.date === todayDateStr);
                      const washerName = (todayComputed?.slots || [])
                        .filter(s => s && s.meal === meal && s.assignedMemberName && s.assignedMemberName !== '-')
                        .map(s => s.assignedMemberName)
                        .join(' & ');
                      const ctx = { washerName, meal, dateStr: todayDateStr };

                      return (
                        <div className="flex items-center gap-2 pt-1 pl-[54px]">
                          <button
                            type="button"
                            onClick={() => notificationService.sendViaWhatsApp(ctx)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-black/[0.04] dark:bg-[#1B1E24] hover:bg-black/[0.08] dark:hover:bg-[#222630] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.15] transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => notificationService.sendViaSMS(ctx)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-black/[0.04] dark:bg-[#1B1E24] hover:bg-black/[0.08] dark:hover:bg-[#222630] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.15] transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                            <span>SMS</span>
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* 8. Sign Out / Logout */}
                  {onSignOut && (
                    <div
                      onClick={async () => {
                        onClose();
                        await onSignOut();
                      }}
                      className="w-full flex items-center justify-between p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] active:bg-black/[0.06] dark:active:bg-white/[0.08] transition-colors text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] flex items-center justify-center shrink-0 border border-black/[0.08] dark:border-white/[0.08] group-hover:scale-105 transition-transform shadow-2xs">
                          <LogOut className="w-5 h-5 text-[#555962] dark:text-[#989CA6]" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-[#111216] dark:text-[#F5F6F8] leading-tight block">
                            Log Out
                          </span>
                          <p className="text-[11px] text-[#555962] dark:text-[#989CA6] truncate mt-0.5">
                            End your current session safely
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#555962] dark:text-[#989CA6] group-hover:text-[#111216] dark:group-hover:text-[#F5F6F8]" />
                    </div>
                  )}
                </div>

                {/* App Info Footer */}
                <div className="pt-4 text-center">
                  <img
                    src="/logo.png"
                    alt="Vessel Wash Logo"
                    className="w-9 h-9 rounded-xl mx-auto mb-2 object-cover border border-black/[0.08] dark:border-white/[0.08] shadow-2xs opacity-90"
                  />
                  <p className="text-[11px] text-[#555962] dark:text-[#989CA6] font-semibold">
                    Vessel Washer App &bull; Continuous Multi-Year Engine
                  </p>
                  <p className="text-[10px] text-[#555962]/70 dark:text-[#989CA6]/70 mt-0.5 tabular-nums">
                    Supabase Cloud Sync &bull; {todayDateStr}
                  </p>
                </div>
              </>
            )}

            {/* VIEW 1: MEMBERS */}
            {currentView === 'members' && (
              <div className="animate-fadeIn -mx-4 -mb-4">
                <MembersScreen
                  members={members}
                  queue={queue}
                  attendanceLogs={attendanceLogs}
                  isAdmin={isAdmin}
                  isPrimaryAdmin={isPrimaryAdmin}
                  adminUserIds={adminUserIds}
                  onToggleAdminRole={onToggleAdminRole}
                  onAddMember={onAddMember}
                  onEditMember={onEditMember}
                  onToggleMemberStatus={onToggleMemberStatus}
                  onRemoveMember={onRemoveMember}
                  onRefreshMembers={onRefreshMembers}
                />
              </div>
            )}

            {/* VIEW 2: ACTIVITY LOGS */}
            {currentView === 'activity' && (
              <div className="animate-fadeIn -mx-4 -mb-4">
                <ActivityScreen
                  activityLogs={activityLogs}
                  members={members}
                  isAdmin={isAdmin}
                  onClearLogs={onClearLogs}
                />
              </div>
            )}

            {/* VIEW 3: ROTATION RULES */}
            {currentView === 'rules' && (
              <div className="space-y-3.5 animate-fadeIn text-xs text-[#111216] dark:text-[#F5F6F8]">
                {/* Sub-tab pills */}
                <div className="grid grid-cols-2 p-1 bg-[#EAE8E2] dark:bg-[#0D0F13] rounded-full border border-black/[0.08] dark:border-white/[0.08] text-[11px] font-bold shadow-inner">
                  <button
                    type="button"
                    onClick={() => setRulesSubTab('rules')}
                    className={`py-1.5 px-2 rounded-full flex items-center justify-center gap-1.5 transition-all select-none truncate cursor-pointer ${
                      rulesSubTab === 'rules'
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(245,192,66,0.35)]'
                        : 'text-[#555962] dark:text-[#989CA6] hover:text-[#111216] dark:hover:text-[#F5F6F8] font-semibold'
                    }`}
                  >
                    <Info className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">Engine Rules &amp; DB</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRulesSubTab('schedule')}
                    className={`py-1.5 px-2 rounded-full flex items-center justify-center gap-1.5 transition-all select-none truncate cursor-pointer ${
                      rulesSubTab === 'schedule'
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(245,192,66,0.35)]'
                        : 'text-[#555962] dark:text-[#989CA6] hover:text-[#111216] dark:hover:text-[#F5F6F8] font-semibold'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">Schedule Preview</span>
                  </button>
                </div>

                {rulesSubTab === 'rules' ? (
                  <div className="space-y-3.5">
                    <div className="p-3.5 rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] space-y-2">
                      <div className="flex items-center gap-1.5 text-[#111216] dark:text-[#F5F6F8] font-bold text-xs">
                        <Info className="w-4 h-4 text-[#F5C042]" />
                        <span>Rotation System Engine Rules</span>
                      </div>
                      <ul className="list-disc pl-4 space-y-1.5 text-[#555962] dark:text-[#989CA6] text-[11px]">
                        <li><strong>Single Shared Queue:</strong> One unified queue for Lunch and Dinner. Lunch is assigned first; dinner continues from the remainder.</li>
                        <li><strong>Washer Selection:</strong> Assigned to whoever is nearest the front of the queue who ate that meal.</li>
                        <li><strong>Absence Defers Turn:</strong> Absent members keep their place at the front; they wash next time they eat.</li>
                        <li><strong>Never-Washed Priority:</strong> Members with fewer washes always sit ahead in the queue.</li>
                        <li><strong>No Make-Up Debt:</strong> Missed duties never create debt.</li>
                      </ul>
                    </div>

                    {/* Supabase Cloud Connection Panel */}
                    <div className="p-3.5 rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-[#111216] dark:text-[#F5F6F8]">
                          <Database className="w-4 h-4 text-[#F5C042]" />
                          <span>Supabase Cloud Database</span>
                        </div>
                        {isSupabaseConfigured ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                            Connected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] text-[#555962] dark:text-[#989CA6] text-[10px] font-bold">
                            Local Storage Mode
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-[#555962] dark:text-[#989CA6] leading-relaxed">
                        Connect your Supabase project to track attendance and sync assignments across devices in Realtime.
                      </p>

                      {isAdmin ? (
                        <div className="space-y-2.5 pt-1">
                          <div>
                            <label className="block text-[10px] font-bold text-[#111216] dark:text-[#F5F6F8] uppercase tracking-wider mb-1">
                              Project URL
                            </label>
                            <input
                              type="text"
                              value={dbUrl}
                              onChange={(e) => setDbUrl(e.target.value)}
                              placeholder="https://xyzcompany.supabase.co"
                              className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-black/[0.1] dark:border-white/[0.08] focus:border-[#F5C042] focus:outline-hidden font-mono bg-[#F2F1ED] dark:bg-[#0D0F13] text-[#111216] dark:text-[#F5F6F8]"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-[#111216] dark:text-[#F5F6F8] uppercase tracking-wider mb-1">
                              Anon / Public API Key
                            </label>
                            <input
                              type="password"
                              value={dbKey}
                              onChange={(e) => setDbKey(e.target.value)}
                              placeholder="eyJhbGciOi..."
                              className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-black/[0.1] dark:border-white/[0.08] focus:border-[#F5C042] focus:outline-hidden font-mono bg-[#F2F1ED] dark:bg-[#0D0F13] text-[#111216] dark:text-[#F5F6F8]"
                            />
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleSaveCredentials}
                              className="flex-1 py-2 px-3 rounded-full bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(245,192,66,0.35)] text-xs font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                            >
                              {savedSuccess ? 'Saved! Reloading...' : 'Save & Connect'}
                            </button>
                            <button
                              type="button"
                              onClick={handleCopySql}
                              className="py-2 px-3 rounded-full bg-black/[0.04] dark:bg-[#1B1E24] hover:bg-black/[0.08] dark:hover:bg-[#222630] text-[#111216] dark:text-[#F5F6F8] text-xs font-semibold flex items-center gap-1 transition-colors border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.15] cursor-pointer"
                              title="Copy SQL Schema for Supabase SQL Editor"
                            >
                              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#555962] dark:text-[#989CA6]" />}
                              <span>{copiedSql ? 'Copied SQL!' : 'Copy SQL'}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-[11px] text-[#555962] dark:text-[#989CA6]">
                          Supabase database configuration is managed by Primary Admin <strong>Kavipriyan</strong>.
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] space-y-2 text-xs">
                      <h4 className="font-bold text-[#111216] dark:text-[#F5F6F8]">Configuration</h4>
                      <div className="flex justify-between py-1 border-b border-black/[0.06] dark:border-white/[0.06] text-[11px]">
                        <span className="text-[#555962] dark:text-[#989CA6]">Timeline:</span>
                        <span className="font-semibold text-[#111216] dark:text-[#F5F6F8]">Continuous Multi-Year</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-black/[0.06] dark:border-white/[0.06] text-[11px]">
                        <span className="text-[#555962] dark:text-[#989CA6]">Current Date:</span>
                        <span className="font-semibold text-[#111216] dark:text-[#F5F6F8] tabular-nums">{todayDateStr}</span>
                      </div>
                      <div className="flex justify-between py-1 text-[11px]">
                        <span className="text-[#555962] dark:text-[#989CA6]">Admin:</span>
                        <span className="font-semibold text-[#111216] dark:text-[#F5F6F8]">👑 Kavipriyan (Primary Admin)</span>
                      </div>
                    </div>

                    {/* Factory Reset */}
                    <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
                      {!isAdmin ? (
                        <div className="p-2.5 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-[11px] text-[#555962] dark:text-[#989CA6] flex items-center gap-2">
                          <Lock className="w-3.5 h-3.5 text-[#555962] dark:text-[#989CA6] shrink-0" />
                          <span>System reset is locked to Primary Admin <strong>Kavipriyan</strong> only.</span>
                        </div>
                      ) : !resetConfirm ? (
                        <button
                          type="button"
                          onClick={() => setResetConfirm(true)}
                          className="text-[#555962] dark:text-[#989CA6] hover:text-[#111216] dark:hover:text-[#F5F6F8] text-xs font-semibold hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset to Excel Seed Data (Admin Only)</span>
                        </button>
                      ) : (
                        <div className="p-3 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] space-y-2">
                          <p className="text-xs text-[#111216] dark:text-[#F5F6F8] font-medium">
                            Reset all attendance records and restore initial members and continuous rotation?
                          </p>
                          <div className="flex gap-2">
                            <Button size="sm" variant="destructive" onClick={handleReset}>
                              Yes, Reset Everything
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => setResetConfirm(false)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="-mx-4 -mb-4">
                    <RotationScreen
                      computedDays={computedDays}
                      todayDateStr={todayDateStr}
                      attendanceLogs={attendanceLogs}
                    />
                  </div>
                )}
              </div>
            )}

            {/* VIEW 4: EXCEL SYNC & UPLOAD */}
            {currentView === 'excel' && (
              <div className="space-y-3 animate-fadeIn text-xs text-[#111216] dark:text-[#F5F6F8]">
                <div className="p-3.5 rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] text-[#111216] dark:text-[#F5F6F8] space-y-1">
                  <span className="font-bold flex items-center gap-1.5 text-xs text-[#111216] dark:text-[#F5F6F8]">
                    <FileSpreadsheet className="w-4 h-4 text-[#F5C042]" />
                    Upload Updated Timetable Excel
                  </span>
                  <p className="text-[11px] text-[#555962] dark:text-[#989CA6] leading-snug">
                    Upload your updated Excel sheet with all past attendance records. The system will detect the last recorded date and seamlessly continue the rotation rules from today onwards.
                  </p>
                </div>

                {/* Upload Area */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-5 rounded-[20px] border-2 border-dashed border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30 bg-white dark:bg-[#15171C] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors active-scale text-center"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-full bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center shadow-xs">
                    <Upload className="w-5 h-5 text-[#F5C042]" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-[#111216] dark:text-[#F5F6F8] block">
                      Click to Browse or Drop Excel File
                    </span>
                    <span className="text-[10px] text-[#555962] dark:text-[#989CA6]">
                      Supports .xlsx, .xls, or .csv (Timetable Format)
                    </span>
                  </div>
                </div>

                {/* Status: Parsing */}
                {uploadStatus === 'parsing' && (
                  <div className="p-3 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-[#111216] dark:text-[#F5F6F8] flex items-center gap-2 text-xs">
                    <Clock className="w-4 h-4 animate-spin text-[#F5C042]" />
                    <span>Reading and analyzing timetable records...</span>
                  </div>
                )}

                {/* Status: Error */}
                {uploadStatus === 'error' && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[#111216] dark:text-[#F5F6F8] space-y-1 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-red-500 dark:text-red-400">
                      <AlertTriangle className="w-4 h-4 text-current" />
                      <span>Import Failed</span>
                    </div>
                    <p className="text-[11px] text-[#555962] dark:text-[#989CA6]">{uploadError}</p>
                  </div>
                )}

                {/* Status: Preview */}
                {uploadStatus === 'preview' && parsedData && (
                  <div className="p-3.5 rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] space-y-2.5">
                    <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.06] pb-2">
                      <span className="font-bold text-xs text-[#111216] dark:text-[#F5F6F8] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                        File Ready for Sync
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#555962] dark:text-[#989CA6] border border-black/[0.08] dark:border-white/[0.08]">
                        {parsedData.sheetName}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                        <span className="text-[#555962] dark:text-[#989CA6] block text-[10px]">Total Days Found</span>
                        <strong className="text-[#111216] dark:text-[#F5F6F8] text-xs tabular-nums">{parsedData.totalRows} days</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06]">
                        <span className="text-[#555962] dark:text-[#989CA6] block text-[10px]">Last Marked Date</span>
                        <strong className="text-[#111216] dark:text-[#F5F6F8] text-xs tabular-nums">{parsedData.lastMarkedDate || 'None'}</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.06] dark:border-white/[0.06] col-span-2">
                        <span className="text-[#555962] dark:text-[#989CA6] block text-[10px]">Recorded Duties Parsed</span>
                        <strong className="text-[#111216] dark:text-[#F5F6F8] text-xs tabular-nums">{parsedData.attendanceLogs.length} historical wash records</strong>
                      </div>
                    </div>

                    {!isAdmin ? (
                      <div className="p-2.5 rounded-xl bg-[#F2F1ED] dark:bg-[#1B1E24] border border-black/[0.08] dark:border-white/[0.08] text-[11px] text-[#555962] dark:text-[#989CA6] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#555962] dark:text-[#989CA6] shrink-0" />
                        <span>Applying Excel updates is locked to Primary Admin <strong>Kavipriyan</strong>.</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyExcel}
                        className="w-full py-2.5 px-3 rounded-full bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 font-bold text-xs shadow-[0_2px_6px_rgba(245,192,66,0.35)] flex items-center justify-center gap-2 active-scale transition-all cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>Apply &amp; Sync Timetable from Excel</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Status: Success */}
                {uploadStatus === 'success' && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center gap-2 text-xs font-bold animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                    <span>Timetable applied successfully! Recalculating rotation...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
