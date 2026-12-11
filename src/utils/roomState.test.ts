import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendChatMessage,
  getInitials,
  isIdentityComplete,
  removeParticipant,
  sanitizeAvatarDataUrl,
  sanitizeCallsign,
  sanitizeChatText,
  sanitizeDepartment,
  sanitizeIdentityName,
  sanitizeImageDataUrl,
  sortParticipants,
  upsertDialogueEntry,
  upsertParticipant,
  type DialogueEntry,
  type Participant,
} from './roomState';

function makeParticipant(overrides: Partial<Participant> & { id: string; name: string }): Participant {
  return {
    department: 'Operations',
    isProfileComplete: true,
    isTransmitting: false,
    joinedAt: 100,
    ...overrides,
  };
}

test('sanitizeCallsign trims whitespace and enforces max length', () => {
  assert.equal(sanitizeCallsign('   Kasun   Perera  '), 'Kasun Perera');
  assert.equal(sanitizeCallsign('   '), 'Anonymous');
  assert.equal(sanitizeCallsign('A'.repeat(40)).length, 24);
});

test('identity and department validation requires both fields', () => {
  assert.equal(sanitizeIdentityName('  Nimal  '), 'Nimal');
  assert.equal(sanitizeDepartment('  Engineering   Dept  '), 'Engineering Dept');
  assert.equal(isIdentityComplete('Nimal', 'Engineering'), true);
  assert.equal(isIdentityComplete('Nimal', '   '), false);
  assert.equal(isIdentityComplete('', 'Engineering'), false);
});

test('sanitizeImageDataUrl and sanitizeAvatarDataUrl validate MIME types and size limits', () => {
  assert.equal(sanitizeImageDataUrl('data:image/jpeg;base64,/9j/4AAQ'), 'data:image/jpeg;base64,/9j/4AAQ');
  assert.equal(sanitizeImageDataUrl('data:image/svg+xml;base64,AAAA'), null);
  assert.equal(sanitizeImageDataUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeAvatarDataUrl('data:image/webp;base64,UklGRg=='), 'data:image/webp;base64,UklGRg==');
  assert.equal(sanitizeAvatarDataUrl('data:image/jpeg;base64,' + 'A'.repeat(170_000)), null);
  assert.equal(getInitials('Kasun Perera'), 'KP');
  assert.equal(getInitials('Nimal'), 'NI');
});

test('sanitizeChatText handles empty and multiline text', () => {
  assert.equal(sanitizeChatText('  hello\nworld '), 'hello world');
  assert.equal(sanitizeChatText('   '), null);
});

test('upsertParticipant is idempotent and updates existing entries', () => {
  const initial = [makeParticipant({ id: 'u1', name: 'Nimal', joinedAt: 100 })];
  const added = upsertParticipant(
    initial,
    makeParticipant({ id: 'u2', name: 'Saman', isTransmitting: true, joinedAt: 200 }),
  );
  assert.equal(added.length, 2);

  const updated = upsertParticipant(
    added,
    makeParticipant({ id: 'u1', name: 'Nimal FM', department: 'Dispatch', isTransmitting: true, joinedAt: 100 }),
  );
  assert.equal(updated.length, 2);
  assert.equal(updated[0].name, 'Nimal FM');
  assert.equal(updated[0].department, 'Dispatch');
  assert.equal(updated[0].isTransmitting, true);
});

test('sortParticipants puts active speakers first and self before peers', () => {
  const list = [
    makeParticipant({ id: 'u2', name: 'Peer', joinedAt: 50 }),
    makeParticipant({ id: 'u1', name: 'Me', joinedAt: 100 }),
    makeParticipant({ id: 'u3', name: 'Speaker', isTransmitting: true, joinedAt: 300 }),
  ];
  const sorted = sortParticipants(list, 'u1');
  assert.deepEqual(
    sorted.map((p) => p.id),
    ['u3', 'u1', 'u2'],
  );
  assert.equal(removeParticipant(sorted, 'u2').length, 2);
});

test('appendChatMessage deduplicates by id and caps list size', () => {
  const msg = {
    id: 'm1',
    senderId: 'u1',
    senderName: 'Kasun',
    frequency: '98.5',
    text: 'Test message',
    timestamp: 1000,
  };
  const first = appendChatMessage([], msg, 2);
  const dup = appendChatMessage(first, msg, 2);
  assert.equal(dup.length, 1);

  const second = appendChatMessage(dup, { ...msg, id: 'm2' }, 2);
  const third = appendChatMessage(second, { ...msg, id: 'm3' }, 2);
  assert.deepEqual(
    third.map((m) => m.id),
    ['m2', 'm3'],
  );
});

test('upsertDialogueEntry updates interim speech in place and caps history', () => {
  const turn1: DialogueEntry = {
    id: 'turn-1',
    kind: 'speech',
    senderId: 'u1',
    senderName: 'Amal',
    senderDepartment: 'IT',
    frequency: '98.5',
    text: 'Hello',
    isFinal: false,
    timestamp: 1000,
  };
  const added = upsertDialogueEntry([], turn1, 2);
  const updated = upsertDialogueEntry(
    added,
    { ...turn1, text: 'Hello everyone!', isFinal: true },
    2,
  );
  assert.equal(updated.length, 1);
  assert.equal(updated[0].text, 'Hello everyone!');
  assert.equal(updated[0].isFinal, true);

  const t2 = upsertDialogueEntry(updated, { ...turn1, id: 'turn-2', text: 'Second' }, 2);
  const t3 = upsertDialogueEntry(t2, { ...turn1, id: 'turn-3', text: 'Third' }, 2);
  assert.deepEqual(
    t3.map((e) => e.id),
    ['turn-2', 'turn-3'],
  );
});
