import { CheckstyleError, CheckstyleReport } from './checkstyle-report';
import { convert } from 'xmlbuilder2';
import { XMLSerializedAsObject, XMLSerializedValue } from 'xmlbuilder2/lib/interfaces';

type XMLNode = XMLSerializedValue | undefined;

/** Narrows a parsed XML node to a single element object, failing the test otherwise. */
function assertElement(node: XMLNode, name: string): asserts node is XMLSerializedAsObject {
    if (node === undefined || typeof node === 'string' || Array.isArray(node) || node instanceof Map) {
        expect.fail(`expected <${name}> to be a single element`);
    }
}

const parseCheckstyle = (xml: string): XMLSerializedAsObject => {
    const parsed = convert(xml, { format: 'object' });
    assertElement(parsed, 'document');
    const checkstyle = parsed.checkstyle;
    assertElement(checkstyle, 'checkstyle');
    return checkstyle;
};

describe('CheckstyleReport', () => {
    let checkstyleReport: CheckstyleReport;

    beforeEach(() => {
        checkstyleReport = new CheckstyleReport();
    });

    it('generates a report', () => {
        checkstyleReport.startFile('test.js');
        checkstyleReport.addError({
            severity: 'warning',
            message: 'do not do this',
            line: 32,
            column: 31,
            source: 'my checkstyle rule',
        });
        checkstyleReport.addError({
            severity: 'error',
            message: 'do not do this',
            line: 32,
            column: 31,
            source: 'my checkstyle rule',
        });
        const result = checkstyleReport.generate({
            prettyPrint: true,
        });

        expect(parseCheckstyle(result)['@version']).toBe('4.3');
    });

    it('does not allow us to start two files at the same time', () => {
        checkstyleReport.startFile('test.js');
        const f = () => {
            checkstyleReport.startFile('test2.js');
        };
        expect(f).toThrow();
    });

    it('can have more than one file', () => {
        checkstyleReport.startFile('test.js');
        checkstyleReport.endFile();
        checkstyleReport.startFile('test2.js');
        checkstyleReport.endFile();
        checkstyleReport.startFile('test3.js');
        const checkstyleElement = parseCheckstyle(checkstyleReport.generate());
        expect(Array.isArray(checkstyleElement.file)).toBe(true);
        expect(checkstyleElement.file).toHaveLength(3);
    });

    it('adds all the required attributes', () => {
        checkstyleReport.startFile('test.js');
        const checkstyleError: CheckstyleError = {
            column: 33,
            line: 92,
            message: 'This should be different',
            severity: 'warning',
            source: 'warning_source',
        };
        checkstyleReport.addError(checkstyleError);
        checkstyleReport.endFile();
        const { file } = parseCheckstyle(checkstyleReport.generate());
        assertElement(file, 'file');
        const { error } = file;
        assertElement(error, 'error');
        for (const [key, value] of Object.entries(checkstyleError)) {
            expect(error[`@${key}`]).toBe(String(value));
        }
        expect(Object.keys(error)).toHaveLength(Object.keys(checkstyleError).length);
    });

    it('ignores properties that are not part of the Checkstyle error', () => {
        checkstyleReport.startFile('test.js');
        const withExtra = { source: 's', line: 1, column: 2, severity: 'error', message: 'm', extra: 'x' } as const;
        checkstyleReport.addError(withExtra);
        checkstyleReport.endFile();
        const { file } = parseCheckstyle(checkstyleReport.generate());
        assertElement(file, 'file');
        const { error } = file;
        assertElement(error, 'error');
        expect(Object.keys(error).sort()).toEqual(['@column', '@line', '@message', '@severity', '@source']);
    });

    it('crashes when misused', () => {
        let f = () => {
            checkstyleReport.addError({
                severity: 'warning',
                message: 'do not do this',
                line: 32,
                column: 31,
                source: 'my checkstyle rule',
            });
        };
        expect(f).toThrow();
        f = () => {
            checkstyleReport.endFile();
        };
        expect(f).toThrow();
    });
});
