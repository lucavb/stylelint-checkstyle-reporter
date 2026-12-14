import { LintResult } from 'stylelint';
import getStdin from 'get-stdin';
import { stylelintToCheckstyle } from './formatter';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/**
 * Shallow structural check for stylelint's JSON output: an array of results,
 * each carrying a `warnings` array. Deeper fields are trusted as stylelint emits them.
 */
const isLintResults = (value: unknown): value is LintResult[] =>
    Array.isArray(value) && value.every((result) => isRecord(result) && Array.isArray(result.warnings));

const run = async (): Promise<void> => {
    let stdinString: string;
    try {
        stdinString = await getStdin();
    } catch {
        console.error('Unable to read from stdin. Did you pass anything?');
        process.exitCode = 1;
        return;
    }
    let parsed: unknown;
    try {
        parsed = JSON.parse(stdinString);
    } catch {
        console.error('Unable to parse stdin as JSON. Did you forget to use -f json?');
        process.exitCode = 1;
        return;
    }
    if (!isLintResults(parsed)) {
        console.error('stdin is not stylelint JSON output. Did you forget to use -f json?');
        process.exitCode = 1;
        return;
    }

    console.log(stylelintToCheckstyle(parsed));
};

void run();
