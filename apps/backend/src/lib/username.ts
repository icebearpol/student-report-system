const MIN_LENGTH = 2;
const MAX_LENGTH = 30;

const RESERVED_CONTAINS = ['admin', 'campusfix', 'moderator'];
const RESERVED_EXACT = ['staff', 'security', 'support', 'official', 'registrar', 'system', 'clinic', 'guard', 'campus'];

const BLOCKED_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'dickhead',
  'pussy',
  'whore',
  'slut',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'puta',
  'putang',
  'gago',
  'tangina',
  'pakyu',
  'pakyew',
  'ulol',
  'kantot',
  'jakol',
  'yawa',
  'pisti',
];

const LOOKALIKES: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
};

function squash(text: string) {
  return text
    .toLowerCase()
    .split('')
    .map((c) => LOOKALIKES[c] ?? c)
    .join('')
    .replace(/[^a-z]/g, '');
}

export function checkUsername(raw: string): { error: string } | { username: string } {
  const username = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (username.length < MIN_LENGTH || username.length > MAX_LENGTH) {
    return { error: `Your username must be ${MIN_LENGTH} to ${MAX_LENGTH} characters long.` };
  }
  if (!/[A-Za-z0-9\u00C0-\u024F]/.test(username)) {
    return { error: 'Your username needs at least one letter or number.' };
  }

  const squashed = squash(username);
  if (RESERVED_CONTAINS.some((w) => squashed.includes(w)) || RESERVED_EXACT.includes(squashed)) {
    return { error: 'That username is reserved. Please choose another one.' };
  }
  if (BLOCKED_WORDS.some((w) => squashed.includes(w))) {
    return { error: 'Please choose an appropriate username.' };
  }

  return { username };
}