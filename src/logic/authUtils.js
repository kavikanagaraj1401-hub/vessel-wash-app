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

export const CORE_MEMBER_DEFS = [
  { key: 'm1', code: 'M1', name: 'Kavipriyan', rotation_order: 1, role: 'primary_admin' },
  { key: 'm2', code: 'M2', name: 'Marudhu', rotation_order: 2, role: 'member' },
  { key: 'm3', code: 'M3', name: 'Suryakumar', rotation_order: 3, role: 'member' },
  { key: 'm4', code: 'M4', name: 'Ponneelan', rotation_order: 4, role: 'member' },
  { key: 'm5', code: 'M5', name: 'Perumal', rotation_order: 5, role: 'member' },
];

/**
 * Resolves a member object to its canonical cycle key ('m1'..'m5') by name first, then code/id.
 */
export function getCanonicalMemberKey(member) {
  if (!member) return null;
  if (typeof member === 'string') {
    const s = member.toLowerCase().trim();
    if (s.includes('kavipriyan') || s.startsWith('kavi')) return 'm1';
    if (s.includes('marudhu')) return 'm2';
    if (s.includes('surya')) return 'm3';
    if (s.includes('ponneelan') || s.includes('ponnelan')) return 'm4';
    if (s.includes('perumal')) return 'm5';
    if (['m1', 'm2', 'm3', 'm4', 'm5'].includes(s)) return s;
    return null;
  }
  const name = String(member.name || member.full_name || '').toLowerCase().trim();
  if (name.includes('kavipriyan') || name.startsWith('kavi')) return 'm1';
  if (name.includes('marudhu')) return 'm2';
  if (name.includes('surya')) return 'm3';
  if (name.includes('ponneelan') || name.includes('ponnelan')) return 'm4';
  if (name.includes('perumal')) return 'm5';

  const code = String(member.code || '').toLowerCase().trim();
  if (['m1', 'm2', 'm3', 'm4', 'm5'].includes(code)) return code;
  const id = String(member.id || '').toLowerCase().trim();
  if (['m1', 'm2', 'm3', 'm4', 'm5'].includes(id)) return id;
  return null;
}

