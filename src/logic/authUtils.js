/**
 * Authentication and User Helpers for Supabase Auth
 */

/**
 * Extracts the exact username portion before '@' (e.g. "kavipriyan" from "kavipriyan@gmail.com").
 * 
 * @param {string} email
 * @returns {string}
 */
export function extractUsername(email = '') {
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return 'member';
  }
  return email.split('@')[0].trim();
}

/**
 * Extracts a clean, human-readable name from an email address (everything before '@').
 * e.g.:
 *  'kavipriyan@gmail.com' -> 'Kavipriyan'
 *  'kavi.priyan@company.com' -> 'Kavi Priyan'
 *  'arun_kumar@example.com' -> 'Arun Kumar'
 *  'marudhu1401@gmail.com' -> 'Marudhu'
 * 
 * @param {string} email
 * @returns {string}
 */
export function extractNameFromEmail(email = '') {
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return 'Member';
  }

  // 1. Get portion before '@'
  let raw = email.split('@')[0].trim();

  // 2. Strip trailing numbers if preceded by letters (e.g. 'kavipriyan1401' -> 'kavipriyan')
  raw = raw.replace(/([a-zA-Z]+)\d+$/g, '$1');

  // 3. Replace separators (., _, -, +) with spaces
  const withSpaces = raw.replace(/[._\-+]+/g, ' ').trim();

  // 4. Capitalize each word
  const words = withSpaces.split(/\s+/).filter(Boolean);
  if (!words.length) return 'Member';

  const capitalized = words
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  return capitalized || 'Member';
}

/**
 * Checks whether the email belongs to Kavipriyan (Primary Administrator).
 * 
 * @param {string} email
 * @returns {boolean}
 */
export function isPrimaryAdminEmail(email = '') {
  if (!email || typeof email !== 'string') return false;
  const lower = email.toLowerCase().trim();
  return lower.includes('kavipriyan') || lower.includes('kavikanagaraj') || lower.startsWith('kavi');
}

/**
 * Checks whether the email belongs to Kavipriyan (Primary Administrator).
 */
export function isKavipriyanEmail(email = '') {
  return isPrimaryAdminEmail(email);
}

/**
 * Checks whether the member, id, or email belongs to Kavipriyan (Primary Administrator).
 * 
 * @param {object|string} target
 * @returns {boolean}
 */
export function isKavipriyan(target) {
  if (!target) return false;
  if (typeof target === 'string') {
    const s = target.toLowerCase().trim();
    return s === 'm1' || s.includes('kavipriyan') || s.includes('kavikanagaraj') || s.startsWith('kavi');
  }
  const name = (target.name || target.full_name || '').toLowerCase();
  const email = (target.email || '').toLowerCase();
  const id = (target.id || '').toLowerCase();
  const code = (target.code || '').toLowerCase();
  return (
    id === 'm1' ||
    code === 'm1' ||
    name.includes('kavipriyan') ||
    email.includes('kavipriyan') ||
    email.includes('kavikanagaraj') ||
    email.startsWith('kavi')
  );
}

/**
 * Checks whether the email belongs to Suryakumar.
 * 
 * @param {string} email
 * @returns {boolean}
 */
export function isSuryakumarEmail(email = '') {
  if (!email || typeof email !== 'string') return false;
  const lower = email.toLowerCase().trim();
  return lower.includes('suryakumar') || lower.includes('surya');
}

/**
 * Checks whether the member, id, or email belongs to Suryakumar (M3).
 * 
 * @param {object|string} target
 * @returns {boolean}
 */
export function isSuryakumar(target) {
  if (!target) return false;
  if (typeof target === 'string') {
    const s = target.toLowerCase().trim();
    return s === 'm3' || s.includes('suryakumar') || s.includes('surya');
  }
  const name = (target.name || target.full_name || '').toLowerCase();
  if (name.includes('perumal')) return false;
  const email = (target.email || '').toLowerCase();
  const id = (target.id || '').toLowerCase();
  const code = (target.code || '').toLowerCase();
  return (
    name.includes('suryakumar') ||
    name.includes('surya') ||
    email.includes('suryakumar') ||
    email.includes('surya') ||
    id === 'm3' ||
    code === 'm3' ||
    ((id === 'm5' || code === 'm5') && (name.includes('surya') || email.includes('surya')))
  );
}

/**
 * Generates a clean default username from a member's name.
 * e.g., 'Arun Kumar' -> 'arun.kumar', 'Kavipriyan' -> 'kavipriyan'
 * 
 * @param {string} name
 * @returns {string}
 */
export function generateDefaultUsername(name = '') {
  if (!name || typeof name !== 'string') return 'member';
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s._-]/g, '')
    .replace(/\s+/g, '.');
  return clean || 'member';
}

/**
 * Generates a secure, human-friendly temporary password.
 * Format: Pass#<4 random digits> or Word#Year
 * 
 * @returns {string}
 */
export function generateTemporaryPassword() {
  const words = ['Vessel', 'Wash', 'Clean', 'Plate', 'Duty', 'Roster'];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}#${num}`;
}

/**
 * Automatically computes the next sequential Member ID and code (e.g., M1, M2... M6+).
 * Finds the highest assigned sequence across member codes, IDs, and rotation orders.
 * 
 * @param {Array} members
 * @returns {{ nextNum: number, code: string, id: string }}
 */
export function getNextMemberSequence(members = []) {
  let maxNum = 0;
  if (Array.isArray(members)) {
    for (const m of members) {
      if (!m) continue;
      // 1. Check code property (e.g. 'M1', 'M2', 'M6')
      if (m.code && typeof m.code === 'string') {
        const match = m.code.trim().match(/^[Mm](\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      }
      // 2. Check id property (e.g. 'm1', 'm2', 'm6')
      if (m.id && typeof m.id === 'string') {
        const match = m.id.trim().match(/^[Mm](\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      }
      // 3. Check rotation_order property
      if (typeof m.rotation_order === 'number' && m.rotation_order > maxNum) {
        maxNum = m.rotation_order;
      }
    }

    // Ensure sequence does not lag behind total member count
    if (members.length > maxNum) {
      maxNum = members.length;
    }
  }

  // Base starting sequence: at least M5 baseline if canonical members exist
  if (maxNum < 5 && Array.isArray(members) && members.length >= 5) {
    maxNum = 5;
  }

  const nextNum = maxNum + 1;
  return {
    nextNum,
    code: `M${nextNum}`,
    id: `m${nextNum}`,
  };
}

export const ARUN_MEMBER_ID = '27c7a36b-6ebc-4065-a297-fd6946d35565';

/**
 * Checks whether the email belongs to Arun (M6).
 *
 * @param {string} email
 * @returns {boolean}
 */
export function isArunEmail(email = '') {
  if (!email || typeof email !== 'string') return false;
  const lower = email.toLowerCase().trim();
  const prefix = lower.split('@')[0] || '';
  return (
    lower === 'arun@vesselwash.app' ||
    prefix === 'arun' ||
    prefix.startsWith('arun.') ||
    prefix.startsWith('arun_') ||
    prefix.startsWith('arun-')
  );
}

/**
 * Checks whether the member, id, or email belongs to Arun (M6).
 *
 * @param {object|string} target
 * @returns {boolean}
 */
export function isArun(target) {
  if (!target) return false;
  if (typeof target === 'string') {
    const s = target.toLowerCase().trim();
    return (
      s === 'm6' ||
      s === ARUN_MEMBER_ID ||
      isArunEmail(s) ||
      /\barun\b/i.test(s)
    );
  }
  const name = String(target.name || target.full_name || '').toLowerCase().trim();
  const email = String(target.email || '').toLowerCase().trim();
  const id = String(target.id || '').toLowerCase().trim();
  const code = String(target.code || '').toLowerCase().trim();
  return (
    id === ARUN_MEMBER_ID ||
    id === 'm6' ||
    code === 'm6' ||
    isArunEmail(email) ||
    /\barun\b/i.test(name)
  );
}

/**
 * Identifies test/placeholder entries that should never appear in active rosters.
 *
 * @param {object} member
 * @returns {boolean}
 */
export function isTestMember(member) {
  if (!member || typeof member !== 'object') return true;
  const name = String(member.name || member.full_name || '').trim();
  const email = String(member.email || '').trim().toLowerCase();
  if (/\btest\b|\bdummy\b|\bsample\b/i.test(name)) return true;
  if (/^test([._\-+@]|$)/i.test(email)) return true;
  return false;
}

/**
 * Checks if a member record is marked inactive / soft-deleted.
 *
 * @param {object} member
 * @returns {boolean}
 */
export function isInactiveMember(member) {
  if (!member || typeof member !== 'object') return true;
  if (member.is_active === false) return true;
  const st = String(member.status || '').toLowerCase().trim();
  return st === 'inactive' || st === 'deleted';
}

/**
 * Resolves whether a member has 'temporary' or 'permanent' tenure across all schema variants
 * (memberType, member_type, tenure_type, isTemporary, is_temporary).
 *
 * @param {object} member
 * @returns {boolean}
 */
export function isTemporaryMember(member) {
  if (!member || typeof member !== 'object') return false;
  if (member.is_temporary === true || member.isTemporary === true) return true;
  const raw = String(member.tenure_type || member.memberType || member.member_type || '')
    .toLowerCase()
    .trim();
  return raw === 'temporary' || raw === 'temp';
}

/**
 * Returns normalized tenure string ('temporary' | 'permanent').
 *
 * @param {object} member
 * @returns {'temporary' | 'permanent'}
 */
export function resolveMemberTenure(member) {
  return isTemporaryMember(member) ? 'temporary' : 'permanent';
}

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const CORE_MEMBER_DEFS = [
  { key: 'm1', uuid: 'aa92f010-5722-4416-83f2-ec9836d75894', code: 'M1', name: 'Kavipriyan', email: 'kavipriyan@vesselwash.app', rotation_order: 1, role: 'primary_admin' },
  { key: 'm2', uuid: '7c3c51c0-dd81-40fe-92cf-1b301742ad42', code: 'M2', name: 'Marudhu', email: 'marudhu@vesselwash.app', rotation_order: 2, role: 'member' },
  { key: 'm3', uuid: '8ea086c6-e94d-4a4c-89d1-10a92a0cf6cf', code: 'M3', name: 'Suryakumar', email: 'suryakumar@vesselwash.app', rotation_order: 3, role: 'member' },
  { key: 'm4', uuid: 'ff4cbd16-5ca4-496d-b29d-3aa2dfdde3da', code: 'M4', name: 'Ponneelan', email: 'ponneelan@vesselwash.app', rotation_order: 4, role: 'member' },
  { key: 'm5', uuid: '58814435-196d-4ceb-925d-062dd1cefa1a', code: 'M5', name: 'Perumal', email: 'perumal@vesselwash.app', rotation_order: 5, role: 'member' },
  { key: 'm6', uuid: ARUN_MEMBER_ID, id: ARUN_MEMBER_ID, code: 'M6', name: 'Arun', email: 'arun@vesselwash.app', rotation_order: 6, role: 'member' },
];

/**
 * Resolves a member object to its canonical cycle key ('m1'..'m6') by name/id/email/code/uuid.
 */
export function getCanonicalMemberKey(member) {
  if (!member) return null;
  if (typeof member === 'string') {
    const s = member.toLowerCase().trim();
    if (s === 'aa92f010-5722-4416-83f2-ec9836d75894' || s === '8cccc193-1946-4c4a-ad3e-94e5b4abbde7') return 'm1';
    if (s === '7c3c51c0-dd81-40fe-92cf-1b301742ad42' || s === '270e1d52-5cda-41a8-879f-75e8af2f6ca6') return 'm2';
    if (s === '8ea086c6-e94d-4a4c-89d1-10a92a0cf6cf' || s === '32ea63ef-11f4-4c5b-9f69-83f2f4d54ae3' || s === 'f102daad-e0e8-4606-a742-06fffb1a0654') return 'm3';
    if (s === 'ff4cbd16-5ca4-496d-b29d-3aa2dfdde3da' || s === '1b69ad00-d0c4-419d-b8f1-5d97233e77fa') return 'm4';
    if (s === '58814435-196d-4ceb-925d-062dd1cefa1a' || s === '015c462e-b63a-497d-a472-63f49e98ee1a') return 'm5';
    if (s.includes('kavipriyan') || s.startsWith('kavi')) return 'm1';
    if (s.includes('marudhu')) return 'm2';
    if (s.includes('surya')) return 'm3';
    if (s.includes('ponneelan') || s.includes('ponnelan')) return 'm4';
    if (s.includes('perumal')) return 'm5';
    if (s === ARUN_MEMBER_ID || isArunEmail(s) || /\barun\b/i.test(s)) return 'm6';
    if (['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].includes(s)) return s;
    return null;
  }
  const authId = String(member.auth_id || '').toLowerCase().trim();
  const id = String(member.id || '').toLowerCase().trim();
  const keyFromUuid = getCanonicalMemberKey(authId) || getCanonicalMemberKey(id);
  if (keyFromUuid) return keyFromUuid;

  const name = String(member.name || member.full_name || '').toLowerCase().trim();
  const email = String(member.email || '').toLowerCase().trim();
  const code = String(member.code || '').toLowerCase().trim();

  if (name.includes('kavipriyan') || name.startsWith('kavi')) return 'm1';
  if (name.includes('marudhu')) return 'm2';
  if (name.includes('surya')) return 'm3';
  if (name.includes('ponneelan') || name.includes('ponnelan')) return 'm4';
  if (name.includes('perumal')) return 'm5';
  if (id === ARUN_MEMBER_ID || isArunEmail(email) || /\barun\b/i.test(name)) return 'm6';

  if (['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].includes(code)) return code;
  if (['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].includes(id)) return id;
  return null;
}

/**
 * Resolves the Supabase UUID (public.members.id) for a member so foreign-keyed
 * tables such as public.bills.created_by_member_id always store a valid member UUID.
 */
export function resolveMemberUuid(target, membersList = []) {
  if (!target) return null;

  if (typeof target === 'object') {
    if (typeof target.auth_id === 'string' && UUID_REGEX.test(target.auth_id.trim())) {
      return target.auth_id.trim().toLowerCase();
    }
    if (typeof target.id === 'string' && UUID_REGEX.test(target.id.trim())) {
      return target.id.trim().toLowerCase();
    }
  } else if (typeof target === 'string' && UUID_REGEX.test(target.trim())) {
    return target.trim().toLowerCase();
  }

  const cKey = getCanonicalMemberKey(target);
  if (Array.isArray(membersList) && membersList.length > 0) {
    const matched = membersList.find((m) => {
      if (!m) return false;
      if (typeof target === 'object' && target.id && m.id === target.id) return true;
      if (typeof target === 'string' && m.id === target) return true;
      return Boolean(cKey && getCanonicalMemberKey(m) === cKey);
    });
    if (matched) {
      if (typeof matched.auth_id === 'string' && UUID_REGEX.test(matched.auth_id.trim())) {
        return matched.auth_id.trim().toLowerCase();
      }
      if (typeof matched.id === 'string' && UUID_REGEX.test(matched.id.trim())) {
        return matched.id.trim().toLowerCase();
      }
    }
  }

  if (cKey) {
    const def = CORE_MEMBER_DEFS.find((d) => d.key === cKey);
    if (def?.uuid) return def.uuid;
  }

  return null;
}

