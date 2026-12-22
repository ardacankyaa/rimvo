import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { setLanguage, t } from '../../src/i18n';
import { english } from '../../src/i18n/tr';

afterEach(() => setLanguage('en'));

const root = join(__dirname, '../..');
function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === 'i18n' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

// Complete messages that can reach the status line, an error notice or a panel
// notice. Literals followed by `+` are fragments of dynamic text and are covered
// by the explicit cases below. RangeError/TypeError are programmer-facing
// argument checks and stay English.
const userMessage = [
  /\b(?:this\.error|new AudioEngineError)\(\s*'[a-z-]+',\s*'([^']+)'(?=\s*[,)])/g,
  /\bnew Error\(\s*'([^']+)'(?=\s*[,)])/g,
  /\bset(?:Message|Notice)\(\s*'([^']+)'(?=\s*[,)])/g,
  /\bt\(\s*'([^']+)'\s*\)/g,
  /\bt\(\s*"([^"]+)"\s*\)/g,
];
// Names, units and identifiers intentionally shown verbatim in both languages.
const verbatim = new Set(['RIMVO', 'kHz', 'EN', 'TR', 'BPM', 'Shift', 'Cue', 'Tempo', 'Flanger', 'Tremolo', 'Drive', 'MP3', 'WAV', 'FLAC', 'MP3 · 320 kbps']);
// Developer-only invariant that cannot be reached by a user action.
const internal = new Set(['Workspace panels need a WorkspacePopoverProvider.']);

function collectMessages(): Map<string, string> {
  const messages = new Map<string, string>();
  for (const file of sourceFiles(join(root, 'src'))) {
    const source = readFileSync(file, 'utf8');
    for (const pattern of userMessage) {
      for (const match of source.matchAll(pattern)) {
        const text = match[1].trim();
        if (/[A-Za-z]{2}/.test(text) && !verbatim.has(text) && !internal.has(text) && !Object.hasOwn(english, text)) messages.set(text, relative(root, file));
      }
    }
  }
  return messages;
}

describe('Turkish translation coverage', () => {
  it('finds the user-facing messages it guards', () => {
    expect(collectMessages().size).toBeGreaterThan(200);
  });

  it('uses English source text as the translation key', () => {
    const turkishKeys = [...collectMessages()].filter(([text]) => /[çğıöşüÇĞİÖŞÜ]/.test(text)).map(([text, file]) => `${file}: ${text}`);
    expect(turkishKeys).toEqual([]);
    expect(Object.keys(english).filter(text => /[çğıöşüÇĞİÖŞÜ]/.test(text))).toEqual([]);
  });

  it('translates every literal user-facing message in the source', () => {
    setLanguage('tr');
    const untranslated = [...collectMessages()].filter(([text]) => t(text) === text).map(([text, file]) => `${file}: ${text}`);
    expect(untranslated).toEqual([]);
  });

  it.each([
    ['Adding 3 local tracks…', '3 yerel parça ekleniyor…'],
    ['Adding 1 local track…', '1 yerel parça ekleniyor…'],
    ['Adding 1 local track to Deck B…', '1 yerel parça B kanalına ekleniyor…'],
    ['Loaded “Deck A.wav” into Deck B. Add the remaining 1 file through Library → Add music, or drop them in Library.', '“Deck A.wav” B kanalına yüklendi. Kalan 1 dosyayı Kütüphane → Müzik ekle ile ekle veya Kütüphane alanına bırak.'],
    ['Replace A with Jump to B', 'A kanalındaki parçayı Jump to B ile değiştir'],
    ['Jump to 01:02.50', '01:02.50 konumuna atla'],
    ['00:12.00 of 03:20.00, 2 times zoom', '00:12.00 / 03:20.00, 2 kat yakınlaştırma'],
    ['2× · Waveform zoom 2x B', '2× · Dalga biçimi yakınlaştırma 2x B'],
    ['Deck A tools', 'A kanalı araçları'],
    ['Jump loop view B', 'Vuruş atlama görünümü B'],
    ['−1 beat · Beat jump back 1 beat A', '−1 vuruş · 1 vuruş geri atla A'],
    ['After hours artwork', 'After hours görseli'],
    ['After hours cover', 'After hours kapağı'],
    ['Loop 1/4 beat A', '1/4 vuruşluk döngü A'],
    ['Loop 32 beats B', '32 vuruşluk döngü B'],
    ['¼ beat · Delay division 1/4 beat A', '¼ vuruş · Yankı bölümü 1/4 vuruş A'],
    ['Unloaded Deck A.', 'A kanalı boşaltıldı.'],
    ['Removed Deck A Anthem from the library. Loaded audio keeps playing.', 'Deck A Anthem kütüphaneden kaldırıldı. Yüklü ses çalmaya devam ediyor.'],
    ['Removed track from the library.', 'Parça kütüphaneden kaldırıldı.'],
    ['Use 120.0 BPM grid A', 'A için 120.0 BPM ızgarasını kullan'],
    ['Use this beat estimate (82% confidence)', 'Bu vuruş tahminini kullan (%82 güven)'],
    ['1 file skipped. Session limit of 200 tracks reached: “late.wav”.', '1 dosya atlandı. 200 parçalık oturum sınırına ulaşıldı: “late.wav”.'],
    ['3 files skipped. Not MP3, WAV or FLAC: “a.txt”, “Not MP3, WAV or FLAC: b.txt”. Empty or larger than 128 MiB: “c.wav”.', '3 dosya atlandı. MP3, WAV veya FLAC değil: “a.txt”, “Not MP3, WAV or FLAC: b.txt”. Boş veya 128 MiB’tan büyük: “c.wav”.'],
  ])('translates the dynamic status %s', (source, expected) => {
    setLanguage('tr');
    expect(t(source)).toBe(expected);
  });
});
