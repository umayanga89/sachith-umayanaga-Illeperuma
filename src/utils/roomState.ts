export interface Participant {
  id: string;
  name: string;
  department: string;
  avatarDataUrl?: string;
  isProfileComplete: boolean;
  isTransmitting: boolean;
  joinedAt: number;
  lastSpokeAt?: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderDepartment?: string;
  senderAvatar?: string;
  frequency: string;
  text: string;
  timestamp: number;
}

export type DialogueKind = 'speech' | 'voice-turn' | 'text' | 'photo';

export interface DialogueEntry {
  id: string;
  kind: DialogueKind;
  senderId: string;
  senderName: string;
  senderDepartment: string;
  senderAvatar?: string;
  frequency: string;
  text?: string;
  imageDataUrl?: string;
  durationSec?: number;
  isFinal?: boolean;
  timestamp: number;
}

export interface ActiveChannelSummary {
  frequency: string;
  listenerCount: number;
  transmittingCount: number;
}

/**
 * Sanitizes a user callsign/name to safe length and single-line text.
 */
export function sanitizeCallsign(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 24);
  return cleaned || 'Anonymous';
}

/**
 * Sanitizes a required display name, returning empty string if blank.
 */
export function sanitizeIdentityName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 24);
}

/**
 * Sanitizes a user's department name, returning empty string if blank.
 */
export function sanitizeDepartment(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 36);
}

/**
 * Returns true only when both user name and department are provided.
 */
export function isIdentityComplete(name: string, department: string): boolean {
  return (
    sanitizeIdentityName(name).length > 0 &&
    sanitizeDepartment(department).length > 0
  );
}

/**
 * Sanitizes chat text and returns null if empty.
 */
export function sanitizeChatText(raw: string): string | null {
  const cleaned = raw.replace(/\r?\n/g, ' ').trim().slice(0, 280);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Validates a base64-encoded JPEG/PNG/WebP data URL for safe photo relay.
 */
export function sanitizeImageDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 650_000) return null;
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Validates a compact base64 avatar data URL (max 160 KB).
 */
export function sanitizeAvatarDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 160_000) return null;
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Extracts 1-2 uppercase initials from a participant's name for avatar fallback.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Idempotently upserts a participant into the channel list.
 */
export function upsertParticipant(
  list: Participant[],
  participant: Participant,
): Participant[] {
  const idx = list.findIndex((p) => p.id === participant.id);
  if (idx === -1) {
    return [...list, participant];
  }
  const next = [...list];
  next[idx] = { ...next[idx], ...participant };
  return next;
}

/**
 * Removes a participant by id safely.
 */
export function removeParticipant(list: Participant[], id: string): Participant[] {
  return list.filter((p) => p.id !== id);
}

/**
 * Sorts participants so active speakers appear first, then self, then join order.
 */
export function sortParticipants(
  list: Participant[],
  selfId: string | null,
): Participant[] {
  return [...list].sort((a, b) => {
    if (a.isTransmitting !== b.isTransmitting) {
      return a.isTransmitting ? -1 : 1;
    }
    if (a.id === selfId && b.id !== selfId) return -1;
    if (b.id === selfId && a.id !== selfId) return 1;
    return a.joinedAt - b.joinedAt;
  });
}

/**
 * Idempotently appends a chat message (deduplicating by id) and caps history length.
 */
export function appendChatMessage(
  messages: ChatMessage[],
  incoming: ChatMessage,
  maxItems = 80,
): ChatMessage[] {
  if (messages.some((m) => m.id === incoming.id)) {
    return messages;
  }
  const next = [...messages, incoming];
  if (next.length > maxItems) {
    return next.slice(next.length - maxItems);
  }
  return next;
}

/**
 * Upserts a dialogue entry (allowing live interim speech turns to update in place)
 * and caps the dialogue timeline size.
 */
export function upsertDialogueEntry(
  entries: DialogueEntry[],
  incoming: DialogueEntry,
  maxItems = 120,
): DialogueEntry[] {
  const idx = entries.findIndex((entry) => entry.id === incoming.id);
  if (idx !== -1) {
    const next = [...entries];
    next[idx] = { ...next[idx], ...incoming };
    return next;
  }
  const next = [...entries, incoming];
  if (next.length > maxItems) {
    return next.slice(next.length - maxItems);
  }
  return next;
}
