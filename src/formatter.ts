import { Formatter, LintResult } from 'stylelint';
import { CheckstyleReport, CheckstyleWriterOptions } from './checkstyle-report';

/**
 * stylelint formatter that renders lint results as a Checkstyle XML report.
 *
 * Usable directly as a stylelint `customFormatter`; the optional third argument
 * lets wrappers tweak serialization (e.g. pretty printing).
 */
export const stylelintToCheckstyle = ((
    stylelintResults: readonly LintResult[],
    _returnValue?: unknown,
    outputConfig?: CheckstyleWriterOptions,
): string => {
    const checkstyleReport = new CheckstyleReport();
    for (const { source, warnings } of stylelintResults) {
        if (!source) {
            continue;
        }
        checkstyleReport.startFile(source);
        for (const { column, line, text, severity, rule } of warnings) {
            checkstyleReport.addError({
                column,
                line,
                message: text,
                severity,
                source: `stylelint.rules.${rule}`,
            });
        }
        checkstyleReport.endFile();
    }
    return checkstyleReport.generate(outputConfig);
}) satisfies Formatter;
