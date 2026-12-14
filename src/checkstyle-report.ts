import { create } from 'xmlbuilder2';
import { XMLBuilder, XMLWriterOptions } from 'xmlbuilder2/lib/interfaces';

const checkstyleVersion = '4.3';

/** Severities a Checkstyle `<error>` element can carry. Mirrors stylelint's `Severity`. */
export type CheckstyleSeverity = 'warning' | 'error';

/** Options controlling how the final XML document is serialized. */
export type CheckstyleWriterOptions = XMLWriterOptions;

/** A single `<error>` entry inside a Checkstyle `<file>` element. */
export interface CheckstyleError {
    readonly source: string;
    readonly line: number;
    readonly column: number;
    readonly severity: CheckstyleSeverity;
    readonly message: string;
}

export class CheckstyleReport {
    private builder: XMLBuilder;

    private fileLevel = false;

    constructor() {
        this.builder = create({ version: '1.0', encoding: 'utf-8' }).ele('checkstyle', {
            version: checkstyleVersion,
        });
    }

    startFile(path: string): void {
        if (this.fileLevel) {
            throw new Error('You have already started a file. Please call endFile first.');
        }
        this.builder = this.builder.ele('file', { name: path });
        this.fileLevel = true;
    }

    endFile(): void {
        this.assertInFile();
        this.builder = this.builder.up();
        this.fileLevel = false;
    }

    addError(error: CheckstyleError): void {
        this.assertInFile();
        // Copy into a fresh object so only the known attributes end up in the XML,
        // even if the caller passes an object with extra properties.
        const { source, line, column, severity, message } = error;
        this.builder = this.builder.ele('error', { source, line, column, severity, message }).up();
    }

    generate(options: CheckstyleWriterOptions = {}): string {
        return this.builder.end(options);
    }

    private assertInFile(): void {
        if (!this.fileLevel) {
            throw new Error('You have not started a file yet. Call startFile first.');
        }
    }
}
