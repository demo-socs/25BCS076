/**
 * MovingMate — Household Member & Helper Sharing Data Model
 *
 * Member shape:
 * {
 *   id: string,
 *   name: string,
 *   role: 'household' | 'family' | 'friend' | 'movers' | 'helper',
 *   phone: string,
 *   email: string,
 *   notes: string,
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

import theme from '../theme/theme';

const { colors } = theme;

export const MEMBER_ROLES = {
  HOUSEHOLD: 'household',
  FAMILY: 'family',
  FRIEND: 'friend',
  MOVERS: 'movers',
  HELPER: 'helper',
};

export const MEMBER_ROLE_META = {
  [MEMBER_ROLES.HOUSEHOLD]: {
    key: MEMBER_ROLES.HOUSEHOLD,
    label: 'Household',
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
  },
  [MEMBER_ROLES.FAMILY]: {
    key: MEMBER_ROLES.FAMILY,
    label: 'Family',
    color: colors.categories.essentials,
    backgroundColor: colors.categories.essentialsSoft,
  },
  [MEMBER_ROLES.FRIEND]: {
    key: MEMBER_ROLES.FRIEND,
    label: 'Friend',
    color: colors.info,
    backgroundColor: colors.infoSoft,
  },
  [MEMBER_ROLES.MOVERS]: {
    key: MEMBER_ROLES.MOVERS,
    label: 'Movers',
    color: colors.categories.utilities,
    backgroundColor: colors.categories.utilitiesSoft,
  },
  [MEMBER_ROLES.HELPER]: {
    key: MEMBER_ROLES.HELPER,
    label: 'Helper',
    color: colors.categories.documents,
    backgroundColor: colors.categories.documentsSoft,
  },
};

export const MEMBER_ROLE_LIST = Object.values(MEMBER_ROLE_META);

const VALID_ROLES = new Set(Object.values(MEMBER_ROLES));

export function getMemberRoleMeta(role) {
  return MEMBER_ROLE_META[role] || MEMBER_ROLE_META[MEMBER_ROLES.HELPER];
}

export function getInitials(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateMemberId() {
  return `mem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createHouseholdMember({
  id,
  name = '',
  role = MEMBER_ROLES.HELPER,
  phone = '',
  email = '',
  notes = '',
  createdAt,
  updatedAt,
} = {}) {
  const nowIso = new Date().toISOString();
  return {
    id: id || generateMemberId(),
    name: String(name).trim(),
    role: VALID_ROLES.has(role) ? role : MEMBER_ROLES.HELPER,
    phone: String(phone || '').trim(),
    email: String(email || '').trim(),
    notes: String(notes || '').trim(),
    createdAt: createdAt || nowIso,
    updatedAt: updatedAt || nowIso,
  };
}

export function updateHouseholdMember(member, updates = {}) {
  return {
    ...member,
    name:
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim()
        : member.name,
    role:
      updates.role && VALID_ROLES.has(updates.role) ? updates.role : member.role,
    phone:
      typeof updates.phone === 'string' ? updates.phone.trim() : member.phone,
    email:
      typeof updates.email === 'string' ? updates.email.trim() : member.email,
    notes:
      typeof updates.notes === 'string' ? updates.notes.trim() : member.notes,
    updatedAt: new Date().toISOString(),
  };
}

export function isValidHouseholdMember(member) {
  if (!member || typeof member !== 'object') return false;
  return (
    typeof member.id === 'string' &&
    member.id.length > 0 &&
    typeof member.name === 'string' &&
    member.name.trim().length > 0 &&
    VALID_ROLES.has(member.role)
  );
}

/**
 * Matches moving-day tasks assigned to a member (case-insensitive by name).
 */
export function getMemberResponsibilities(memberName, tasks = []) {
  const target = String(memberName || '').trim().toLowerCase();
  const assigned = target
    ? tasks.filter(
        (task) => String(task.assignedTo || '').trim().toLowerCase() === target
      )
    : [];

  const total = assigned.length;
  const completed = assigned.filter((task) => task.completed).length;
  const pending = total - completed;
  const progress = total > 0 ? completed / total : 0;

  return {
    tasks: assigned,
    total,
    completed,
    pending,
    progress,
    percent: Math.round(progress * 100),
  };
}

/**
 * Formats a concise shareable responsibility summary for a helper.
 */
export function buildMemberShareText(member, tasks = []) {
  const { tasks: assigned, completed, total } = getMemberResponsibilities(
    member.name,
    tasks
  );
  const lines = [
    `MovingMate — Tasks for ${member.name}`,
    `Progress: ${completed}/${total} completed`,
    '--------------------------------',
  ];

  if (assigned.length === 0) {
    lines.push('No tasks assigned yet.');
  } else {
    assigned.forEach((task) => {
      const check = task.completed ? '[x]' : '[ ]';
      const slot = task.timeSlot ? ` (${task.timeSlot})` : '';
      lines.push(`${check} ${task.title}${slot}`);
    });
  }

  return lines.join('\n');
}

export const SAMPLE_HOUSEHOLD_MEMBERS = [
  createHouseholdMember({
    id: 'mem_1',
    name: 'Me',
    role: MEMBER_ROLES.HOUSEHOLD,
    phone: '',
    email: '',
    notes: 'Main move coordinator & final inspection lead.',
  }),
  createHouseholdMember({
    id: 'mem_2',
    name: 'Partner',
    role: MEMBER_ROLES.HOUSEHOLD,
    phone: '+1 (555) 201-4430',
    email: 'partner@example.com',
    notes: 'Handles essentials bag and new home key handoff.',
  }),
  createHouseholdMember({
    id: 'mem_3',
    name: 'Family',
    role: MEMBER_ROLES.FAMILY,
    phone: '+1 (555) 390-1182',
    email: '',
    notes: 'Helping with final cleaning and kitchen unpacking.',
  }),
  createHouseholdMember({
    id: 'mem_4',
    name: 'Movers Crew',
    role: MEMBER_ROLES.MOVERS,
    phone: '1-800-555-0199',
    email: 'dispatch@movingcrew.example',
    notes: 'Arrival window 8:00 AM–8:30 AM.',
  }),
];

export default {
  MEMBER_ROLES,
  MEMBER_ROLE_META,
  MEMBER_ROLE_LIST,
  getMemberRoleMeta,
  getInitials,
  generateMemberId,
  createHouseholdMember,
  updateHouseholdMember,
  isValidHouseholdMember,
  getMemberResponsibilities,
  buildMemberShareText,
  SAMPLE_HOUSEHOLD_MEMBERS,
};
