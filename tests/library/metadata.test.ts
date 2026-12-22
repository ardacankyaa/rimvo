import { describe, expect, it } from 'vitest';
const modules = import.meta.glob('../../src/library/metadata.ts');
async function api() {
    const load = Object.values(modules)[0];
    expect(load, 'local metadata reader exists').toBeTypeOf('function');
    return await load() as {
        readTrackMetadata(file: File): Promise<{
            title: string;
            artist: string;
            artwork: Blob | null;
        }>;
    };
}
function frame(name: string, data: number[]) { const size = data.length; return [...Array.from(name, c => c.charCodeAt(0)), 0, 0, 0, size, 0, 0, ...data]; }
function tag(frames: number[]) { const n = frames.length; return new Uint8Array([73, 68, 51, 3, 0, 0, (n >>> 21) & 127, (n >>> 14) & 127, (n >>> 7) & 127, n & 127, ...frames]); }
describe('bounded local track metadata', () => {
    it('uses safe filename fallbacks without cloud lookups', async () => { const { readTrackMetadata } = await api(); expect(await readTrackMetadata(new File(['RIFF'], 'night-walk.wav'))).toEqual({ title: 'night-walk', artist: 'Local track', artwork: null }); });
    it('reads WAV duration from bounded headers before deck decoding', async () => {
        const { readTrackMetadata } = await api() as {
            readTrackMetadata(file: File): Promise<{
                durationSeconds?: number;
            }>;
        };
        const bytes = new Uint8Array(44 + 48000 * 2);
        const v = new DataView(bytes.buffer);
        bytes.set([82, 73, 70, 70]);
        v.setUint32(4, bytes.length - 8, true);
        bytes.set([87, 65, 86, 69, 102, 109, 116, 32], 8);
        v.setUint32(16, 16, true);
        v.setUint16(20, 1, true);
        v.setUint16(22, 1, true);
        v.setUint32(24, 48000, true);
        v.setUint16(32, 2, true);
        v.setUint16(34, 16, true);
        bytes.set([100, 97, 116, 97], 36);
        v.setUint32(40, 48000 * 2, true);
        expect((await readTrackMetadata(new File([bytes], 'one-second.wav'))).durationSeconds).toBe(1);
    });
    it('reads ID3 text and embedded PNG without interpreting title markup', async () => { const { readTrackMetadata } = await api(); const png = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0]; const bytes = tag([...frame('TIT2', [3, ...Array.from('<b>Night</b>', c => c.charCodeAt(0))]), ...frame('TPE1', [3, 65, 114, 100, 97]), ...frame('APIC', [0, ...Array.from('image/png', c => c.charCodeAt(0)), 0, 3, 0, ...png])]); const m = await readTrackMetadata(new File([bytes], 'tone.mp3')); expect(m.title).toBe('<b>Night</b>'); expect(m.artist).toBe('Arda'); expect(m.artwork?.type).toBe('image/png'); expect(m.artwork?.size).toBe(png.length); });
    it('reads UTF-16 ID3 text in either byte order', async () => { const { readTrackMetadata } = await api(); const utf16 = (value: string, bigEndian: boolean) => [1, ...(bigEndian ? [0xfe, 0xff] : [0xff, 0xfe]), ...Array.from(value).flatMap(c => bigEndian ? [0, c.charCodeAt(0)] : [c.charCodeAt(0), 0])]; const bytes = tag([...frame('TIT2', utf16('Night', true)), ...frame('TPE1', utf16('Arda', false))]); const m = await readTrackMetadata(new File([bytes], 'tone.mp3')); expect(m.title).toBe('Night'); expect(m.artist).toBe('Arda'); });
    it('reads FLAC duration behind a leading ID3v2 tag and keeps the ID3 title', async () => { const { readTrackMetadata } = await api() as { readTrackMetadata(file: File): Promise<{ title: string; durationSeconds?: number }> }; const info = new Uint8Array(34); const packed = (48000n << 44n) | (1n << 41n) | (15n << 36n) | 96000n; for (let n = 0; n < 8; n++) info[10 + n] = Number((packed >> BigInt(56 - n * 8)) & 255n); const flac = [102, 76, 97, 67, 128, 0, 0, 34, ...info]; const bytes = new Uint8Array([...tag(frame('TIT2', [3, ...Array.from('Tagged', c => c.charCodeAt(0))])), ...flac]); const m = await readTrackMetadata(new File([bytes], 'tagged.flac')); expect(m.title).toBe('Tagged'); expect(m.durationSeconds).toBe(2); });
    it('rejects linked artwork and malformed metadata bounds safely', async () => { const { readTrackMetadata } = await api(); const linked = tag(frame('APIC', [0, 45, 45, 62, 0, 3, 0, ...Array.from('https://example.invalid/private', c => c.charCodeAt(0))])); expect((await readTrackMetadata(new File([linked], 'tone.mp3'))).artwork).toBeNull(); expect((await readTrackMetadata(new File([new Uint8Array([73, 68, 51, 4, 0, 0, 127, 127, 127, 127])], 'broken.mp3'))).title).toBe('broken'); });
    it('reads text behind artwork larger than the first read', async () => {
        const { readTrackMetadata } = await api();
        const ascii = (value: string) => Array.from(value, c => c.charCodeAt(0));
        const big = (name: string, data: Uint8Array) => { const out = new Uint8Array(10 + data.length); out.set(ascii(name)); new DataView(out.buffer).setUint32(4, data.length); out.set(data, 10); return out; };
        const join = (...parts: (Uint8Array | number[])[]) => { const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0)); let at = 0; for (const part of parts) { out.set(part, at); at += part.length; } return out; };
        const art = new Uint8Array(3 * 1024 * 1024).fill(7);
        const frames = join(big('APIC', art), frame('TIT2', [3, ...ascii('Behind')]), frame('TPE1', [3, ...ascii('Large art')]));
        const n = frames.length, head = [73, 68, 51, 3, 0, 0, (n >>> 21) & 127, (n >>> 14) & 127, (n >>> 7) & 127, n & 127];
        expect(await readTrackMetadata(new File([join(head, frames, new Uint8Array(64))], 'large.mp3'))).toMatchObject({ title: 'Behind', artist: 'Large art' });
        const comment = (value: string) => join([value.length, 0, 0, 0], ascii(value));
        const tags = join([0, 0, 0, 0, 1, 0, 0, 0], comment('TITLE=FLAC title'));
        const flac = join(ascii('fLaC'), [6, 0x30, 0, 0], art, [0x84, 0, 0, tags.length], tags);
        expect((await readTrackMetadata(new File([flac], 'large.flac'))).title).toBe('FLAC title');
    });
    it('reads tags that end just inside the 32 MiB tag limit', async () => {
        const { readTrackMetadata } = await api();
        const MiB = 1024 * 1024, ascii = (value: string) => Array.from(value, c => c.charCodeAt(0));
        const art = Math.floor(31.5 * MiB), title = frame('TIT2', [3, ...ascii('Near the limit')]);
        const mp3 = new Uint8Array(34 * MiB), n = 10 + art + title.length;
        mp3.set([73, 68, 51, 3, 0, 0, (n >>> 21) & 127, (n >>> 14) & 127, (n >>> 7) & 127, n & 127, ...ascii('APIC')]);
        new DataView(mp3.buffer).setUint32(14, art);
        mp3.set(title, 20 + art);
        expect((await readTrackMetadata(new File([mp3], 'limit.mp3'))).title).toBe('Near the limit');

        // The comment block ends exactly at the limit, with audio after it.
        const comment = 'TITLE=FLAC limit', tags = [0, 0, 0, 0, 1, 0, 0, 0, comment.length, 0, 0, 0, ...ascii(comment)];
        const flac = new Uint8Array(33 * MiB), padding = 32 * MiB - 4 - 12 - tags.length, first = padding >> 1, second = padding - first;
        const header = (type: number, size: number) => [type, size >>> 16, (size >>> 8) & 255, size & 255];
        flac.set([...ascii('fLaC'), ...header(1, first)]);
        flac.set(header(1, second), 8 + first);
        flac.set([...header(0x84, tags.length), ...tags], 12 + padding);
        expect((await readTrackMetadata(new File([flac], 'limit.flac'))).title).toBe('FLAC limit');
    });
    it('drops the byte-order mark in front of every UTF-16 value', async () => {
        const { readTrackMetadata } = await api();
        const utf16 = (value: string) => [0xff, 0xfe, ...Array.from(value).flatMap(c => [c.charCodeAt(0), 0])];
        const bytes = tag(frame('TPE1', [1, ...utf16('Arda'), 0, 0, ...utf16('Rimvo'), 0, 0]));
        expect((await readTrackMetadata(new File([bytes], 'duo.mp3'))).artist).toBe('Arda, Rimvo');
    });
    it('separates several artists stored in one ID3 frame', async () => {
        const { readTrackMetadata } = await api();
        const bytes = tag(frame('TPE1', [3, ...Array.from('Arda\0Rimvo\0', c => c.charCodeAt(0))]));
        expect((await readTrackMetadata(new File([bytes], 'duo.mp3'))).artist).toBe('Arda, Rimvo');
    });
    it('keeps malformed and implausible BPM tags unavailable', async () => {
        const { readTrackMetadata } = await api() as {
            readTrackMetadata(file: File): Promise<{
                bpm?: number;
            }>;
        };
        for (const value of ['NaN', '0', '-120', '9999', '120junk']) {
            const bytes = tag(frame('TBPM', [3, ...Array.from(value, c => c.charCodeAt(0))]));
            expect((await readTrackMetadata(new File([bytes], 'bad-bpm.mp3'))).bpm).toBeUndefined();
        }
    });
    it('reads declared BPM tags without marking them as a reliable audio grid', async () => { const { readTrackMetadata } = await api() as {
        readTrackMetadata(file: File): Promise<{
            bpm?: number;
        }>;
    }; const bytes = tag(frame('TBPM', [3, 49, 50, 56])); expect((await readTrackMetadata(new File([bytes], 'tagged.mp3'))).bpm).toBe(128); });
});
