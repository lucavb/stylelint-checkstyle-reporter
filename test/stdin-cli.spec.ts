import { spawnSync } from 'child_process';
import { existsSync } from 'fs';

const bin = 'dist/reporter-with-stdin.mjs';
const run = (input: string) => spawnSync('node', [bin], { input, encoding: 'utf-8' });

describe.skipIf(!existsSync(bin))('reporter-with-stdin', () => {
    it('converts stylelint JSON to checkstyle XML', () => {
        const result = run(JSON.stringify([{ source: 'a.css', warnings: [] }]));
        expect(result.status).toBe(0);
        expect(result.stdout).toContain('<checkstyle');
    });

    it.each([
        ['not json', 'Unable to parse stdin as JSON'],
        ['{}', 'not stylelint JSON output'],
        ['[{"source":"a.css"}]', 'not stylelint JSON output'],
    ])('exits non-zero for invalid input %p', (input, message) => {
        const result = run(input);
        expect(result.status).toBe(1);
        expect(result.stderr).toContain(message);
        expect(result.stdout).toBe('');
    });

    // get-stdin 10 resolves to an empty string on a TTY instead of waiting for input.
    // `script` (BSD syntax) provides the pty, so this only runs on macOS.
    it.skipIf(process.platform !== 'darwin')('fails fast instead of hanging when stdin is a terminal', () => {
        const result = spawnSync('script', ['-q', '/dev/null', 'node', bin], {
            stdio: ['ignore', 'pipe', 'pipe'],
            encoding: 'utf-8',
            timeout: 10_000,
        });
        expect(result.status).toBe(1);
        expect(result.stdout).toContain('Unable to parse stdin as JSON');
    });
});
