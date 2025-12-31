import chalk from 'chalk';
import type { BaseError } from '../../shared/errors/base-error.js';
import type { SchemaError } from '../../shared/errors/schema-error.js';

/**
 * Error formatting utility for CLI display
 * Provides RFC 7807 compliant error output with enhanced context and suggestions
 */

export interface SourceContext {
  line: number;
  column: number;
  contextLines: string[];
  startLineNumber: number;
  errorLineIndex: number;
}

export interface ValidationErrorItem {
  path: string;
  message: string;
  keyword?: string;
  params?: Record<string, unknown>;
}

/**
 * Extract source code context around an error position
 * @param content - Full source content
 * @param line - 1-based line number
 * @param column - 1-based column number
 * @param contextLines - Number of lines before/after to include
 */
export function extractContext(
  content: string,
  line: number,
  column: number,
  contextLines = 2
): SourceContext {
  const lines = content.split('\n');
  const errorLineIndex = line - 1;

  // Clamp to valid range
  const startIndex = Math.max(0, errorLineIndex - contextLines);
  const endIndex = Math.min(lines.length - 1, errorLineIndex + contextLines);

  const contextLinesList = lines.slice(startIndex, endIndex + 1);
  const relativeErrorLineIndex = errorLineIndex - startIndex;

  return {
    line,
    column,
    contextLines: contextLinesList,
    startLineNumber: startIndex + 1,
    errorLineIndex: relativeErrorLineIndex
  };
}

/**
 * Generate visual pointer (^) at error column position
 * @param column - 1-based column number
 * @param maxLineNumber - Maximum line number in context (for width calculation)
 */
export function generatePointer(
  column: number,
  maxLineNumber: number
): string {
  const lineNumWidth = String(maxLineNumber).length;
  const prefix = ' '.repeat(lineNumWidth) + ' | ';

  // Column is 1-based, but we need 0-based for padding
  const padding = ' '.repeat(Math.max(0, column - 1));

  return prefix + padding + '^';
}

/**
 * Expand tabs to spaces for consistent column calculation
 */
function normalizeTabs(line: string, tabWidth = 2): string {
  return line.replace(/\t/g, ' '.repeat(tabWidth));
}

/**
 * Truncate long lines for readability
 */
function truncateLongLine(line: string, maxLength = 100): string {
  if (line.length <= maxLength) {
    return line;
  }

  const halfLength = Math.floor((maxLength - 3) / 2);
  return line.slice(0, halfLength) + '...' + line.slice(-halfLength);
}

/**
 * Format context lines with line numbers and visual pointer
 */
function formatContextLines(context: SourceContext): string {
  const { contextLines, startLineNumber, errorLineIndex, column } = context;
  const maxLineNumber = startLineNumber + contextLines.length - 1;
  const lineNumWidth = String(maxLineNumber).length;

  let output = '';

  contextLines.forEach((line, index) => {
    const currentLineNumber = startLineNumber + index;
    const lineNum = String(currentLineNumber).padEnd(lineNumWidth);

    // Normalize tabs and truncate long lines
    const normalizedLine = normalizeTabs(line);
    const displayLine = truncateLongLine(normalizedLine);

    if (index === errorLineIndex) {
      // Error line in red
      output += chalk.red(`${lineNum} | ${displayLine}\n`);
      // Add pointer line
      const normalizedColumn = normalizeTabs(line).slice(0, column).length;
      output += generatePointer(normalizedColumn + 1, maxLineNumber);
      output += '\n';
    } else {
      // Context lines in gray
      output += chalk.gray(`${lineNum} | ${displayLine}\n`);
    }
  });

  return output;
}

/**
 * Main error formatter class
 */
export class ErrorFormatter {
  /**
   * Format an error with appropriate context
   */
  static format(
    error: Error | BaseError,
    sourceContent?: string,
    options: {
      includeContext?: boolean;
      includeRfc7807?: boolean;
      colorize?: boolean;
    } = {}
  ): string {
    const {
      includeContext = true,
      includeRfc7807 = true,
      colorize = true
    } = options;

    // Check if it's a SchemaError (has toProblemDetails)
    if ('toProblemDetails' in error) {
      const problemDetails = (error as any).toProblemDetails();

      // Detect error type based on problem details type
      if (problemDetails.type?.includes('json-parse-error')) {
        return this.formatParseError(
          error as SchemaError,
          sourceContent,
          { includeContext, includeRfc7807, colorize }
        );
      }

      if (problemDetails.type?.includes('schema-validation-error')) {
        return this.formatValidationError(
          error as SchemaError,
          { includeContext, includeRfc7807, colorize }
        );
      }
    }

    // Generic error formatting
    return this.formatGenericError(error, { includeRfc7807, colorize });
  }

  /**
   * Format JSON parse error with source context and pointer
   */
  static formatParseError(
    error: SchemaError,
    sourceContent?: string,
    options: {
      includeContext?: boolean;
      includeRfc7807?: boolean;
      colorize?: boolean;
    } = {}
  ): string {
    const {
      includeContext = true,
      includeRfc7807 = true,
      colorize = true
    } = options;

    const problemDetails = error.toProblemDetails();
    const line = problemDetails.line as number | undefined;
    const column = problemDetails.column as number | undefined;

    let output = '';

    // Header
    if (colorize) {
      output += chalk.red.bold('✗ JSON Parse Error\n');
    } else {
      output += '✗ JSON Parse Error\n';
    }

    // Error message
    if (colorize) {
      output += chalk.white(error.message) + '\n';
    } else {
      output += error.message + '\n';
    }

    // Source context with pointer (if available)
    if (includeContext && line && column && sourceContent) {
      output += '\n';
      const context = extractContext(sourceContent, line, column);
      output += formatContextLines(context);
    }

    // Suggestion
    const suggestion = problemDetails.suggestion as string | undefined;
    if (suggestion) {
      output += '\n';
      if (colorize) {
        output += chalk.yellow('💡 Suggestion:\n') + suggestion + '\n';
      } else {
        output += 'Suggestion:\n' + suggestion + '\n';
      }
    }

    // Documentation link
    const documentation = problemDetails.documentation as string | undefined;
    if (documentation) {
      output += '\n';
      if (colorize) {
        output += chalk.cyan('📚 Documentation: ') + documentation + '\n';
      } else {
        output += 'Documentation: ' + documentation + '\n';
      }
    }

    // RFC 7807 details
    if (includeRfc7807) {
      output += '\n';
      if (colorize) {
        output += chalk.gray(JSON.stringify(problemDetails, null, 2));
      } else {
        output += JSON.stringify(problemDetails, null, 2);
      }
    }

    return output;
  }

  /**
   * Format validation error with multiple sub-errors
   */
  static formatValidationError(
    error: SchemaError,
    options: {
      includeContext?: boolean;
      includeRfc7807?: boolean;
      colorize?: boolean;
    } = {}
  ): string {
    const {
      includeRfc7807 = true,
      colorize = true
    } = options;

    const problemDetails = error.toProblemDetails();
    const allErrors = problemDetails.allErrors as ValidationErrorItem[] | undefined;
    const maxErrorsToShow = 10;

    let output = '';

    // Header
    if (colorize) {
      output += chalk.red.bold('✗ Schema Validation Error\n');
    } else {
      output += '✗ Schema Validation Error\n';
    }

    // Error message
    if (colorize) {
      output += chalk.white(error.message) + '\n';
    } else {
      output += error.message + '\n';
    }

    // All errors (if multiple)
    if (allErrors && allErrors.length > 0) {
      output += '\n';

      if (allErrors.length > 1) {
        if (colorize) {
          output += chalk.white(`Found ${allErrors.length} validation errors:\n\n`);
        } else {
          output += `Found ${allErrors.length} validation errors:\n\n`;
        }
      }

      const displayErrors = allErrors.slice(0, maxErrorsToShow);

      displayErrors.forEach((err, idx) => {
        const pathDisplay = err.path || 'root';
        const messageDisplay = err.message || 'Unknown error';

        if (colorize) {
          output += chalk.gray(`${idx + 1}. `);
          output += chalk.cyan(pathDisplay) + ': ';
          output += chalk.white(messageDisplay) + '\n';
        } else {
          output += `${idx + 1}. ${pathDisplay}: ${messageDisplay}\n`;
        }
      });

      if (allErrors.length > maxErrorsToShow) {
        const remaining = allErrors.length - maxErrorsToShow;
        if (colorize) {
          output += chalk.gray(`... and ${remaining} more errors\n`);
        } else {
          output += `... and ${remaining} more errors\n`;
        }
      }
    }

    // Suggestion
    const suggestion = problemDetails.suggestion as string | undefined;
    if (suggestion) {
      output += '\n';
      if (colorize) {
        output += chalk.yellow('💡 Suggestion:\n') + suggestion + '\n';
      } else {
        output += 'Suggestion:\n' + suggestion + '\n';
      }
    }

    // Documentation link
    const documentation = problemDetails.documentation as string | undefined;
    if (documentation) {
      output += '\n';
      if (colorize) {
        output += chalk.cyan('📚 Documentation: ') + documentation + '\n';
      } else {
        output += 'Documentation: ' + documentation + '\n';
      }
    }

    // RFC 7807 details
    if (includeRfc7807) {
      output += '\n';
      if (colorize) {
        output += chalk.gray(JSON.stringify(problemDetails, null, 2));
      } else {
        output += JSON.stringify(problemDetails, null, 2);
      }
    }

    return output;
  }

  /**
   * Format generic error (FileError or unknown errors)
   */
  static formatGenericError(
    error: Error | BaseError,
    options: {
      includeRfc7807?: boolean;
      colorize?: boolean;
    } = {}
  ): string {
    const {
      includeRfc7807 = true,
      colorize = true
    } = options;

    let output = '';

    // Check if it has RFC 7807 format
    if ('toProblemDetails' in error) {
      const problemDetails = (error as any).toProblemDetails();

      if (colorize) {
        output += chalk.red.bold('✗ Error\n');
        output += chalk.white(problemDetails.detail || error.message) + '\n';
      } else {
        output += '✗ Error\n';
        output += (problemDetails.detail || error.message) + '\n';
      }

      // Suggestion if present
      const suggestion = problemDetails.suggestion as string | undefined;
      if (suggestion) {
        output += '\n';
        if (colorize) {
          output += chalk.yellow('💡 Suggestion:\n') + suggestion + '\n';
        } else {
          output += 'Suggestion:\n' + suggestion + '\n';
        }
      }

      // Documentation link if present
      const documentation = problemDetails.documentation as string | undefined;
      if (documentation) {
        output += '\n';
        if (colorize) {
          output += chalk.cyan('📚 Documentation: ') + documentation + '\n';
        } else {
          output += 'Documentation: ' + documentation + '\n';
        }
      }

      // RFC 7807 details
      if (includeRfc7807) {
        output += '\n';
        if (colorize) {
          output += chalk.gray(JSON.stringify(problemDetails, null, 2));
        } else {
          output += JSON.stringify(problemDetails, null, 2);
        }
      }
    } else {
      // Plain Error object
      if (colorize) {
        output += chalk.red.bold('✗ Error\n');
        output += chalk.white(error.message) + '\n';
      } else {
        output += '✗ Error\n';
        output += error.message + '\n';
      }
    }

    return output;
  }

  /**
   * Convert error to RFC 7807 JSON format
   */
  static toRfc7807Json(error: Error | BaseError): string {
    if ('toProblemDetails' in error) {
      const problemDetails = (error as any).toProblemDetails();
      return JSON.stringify(problemDetails, null, 2);
    }

    return JSON.stringify(
      {
        type: 'urn:chaos-gen:error:unknown',
        title: 'Unknown Error',
        detail: error.message
      },
      null,
      2
    );
  }
}
