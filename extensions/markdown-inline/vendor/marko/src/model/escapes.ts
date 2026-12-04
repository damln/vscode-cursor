const WORD = /[\p{L}\p{N}]/u;

function canStrike(value: string): boolean {
  let opener = false;
  for (let i = 0; i < value.length; i++) {
    if (value[i] !== '~') continue;
    if (opener && /\S/.test(value[i - 1] ?? '')) return true;
    if (/\S/.test(value[i + 1] ?? '')) opener = true;
  }
  return false;
}

export function relaxEscapes(escaped: string, value: string): string {
  const strike = canStrike(value);
  const linkLike = /\][ \t]*[([:]/.test(value);
  return escaped.replace(
    /\\\\|\\([_:@~[.()])/g,
    (match: string, char: string | undefined, offset: number, whole: string) =>
      relaxEscape(match, char, whole[offset - 1] ?? '', whole.slice(offset + 2), strike, linkLike),
  );
}

function relaxEscape(
  match: string,
  char: string | undefined,
  before: string,
  after: string,
  strike: boolean,
  linkLike: boolean,
): string {
  switch (char) {
    case '_': {
      const insideWord = WORD.test(before) && WORD.test(after[0] ?? '');
      return insideWord ? '_' : match;
    }
    case ':':
    case '@':
      return char;
    case '.':
      return /[Ww]/.test(before) ? '.' : match;
    case '~':
      return strike ? match : '~';
    case '[':
      return linkLike || /^[ xX]\]/.test(after) ? match : '[';
    case '(':
    case ')':
      return char;
    default:
      return match;
  }
}
