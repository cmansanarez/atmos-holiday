// greeting.js — who the card is to and from, read from ?to= and ?from=
// Values are only ever shown through textContent or canvas text, never as HTML.

const MAX_NAME     = 32;
const DEFAULT_FROM = 'Cam, Tanner, Hemy & Honey';

export function cleanName(raw) {
  const text = (raw || '')
    .slice(0, 500)
    .normalize('NFC')
    .replace(/[\p{Cc}\p{Co}\p{Cn}\p{Cs}\u2028\u2029\u202A-\u202E\u2066-\u2069\u200B\u200E\u200F\uFEFF]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(text).slice(0, MAX_NAME).join('').trim();
}

export function readGreeting(search) {
  const params = new URLSearchParams(search);
  const to     = cleanName(params.get('to'));
  const from   = cleanName(params.get('from')) || DEFAULT_FROM;
  return {
    message:   to ? `Happy Holidays, ${to}` : 'Happy Holidays',
    signature: `— from ${from}`,
    prompt:    to ? `${to}, tap to open your card` : 'tap to open your card',
  };
}
