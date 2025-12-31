// RFC 7807 Problem Details for error responses
export interface ProblemDetails {
  type: string;        // URI reference identifying the problem type
  title: string;       // Short, human-readable summary
  detail: string;      // Human-readable explanation
  instance?: string;   // URI reference identifying the specific occurrence
  status?: number;     // HTTP status code
  suggestion?: string; // Actionable suggestion for fixing the error
  documentation?: string; // Link to related documentation
}

// Base error class following RFC 7807
export class BaseError extends Error {
  public readonly type: string;
  public readonly title: string;
  public readonly detail: string;
  public readonly instance?: string;
  public readonly status?: number;
  public readonly suggestion?: string;
  public readonly documentation?: string;

  constructor(problemDetails: ProblemDetails) {
    super(problemDetails.detail);
    this.name = 'BaseError';
    this.type = problemDetails.type;
    this.title = problemDetails.title;
    this.detail = problemDetails.detail;
    this.instance = problemDetails.instance;
    this.status = problemDetails.status;
    this.suggestion = problemDetails.suggestion;
    this.documentation = problemDetails.documentation;

    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor);
  }

  toProblemDetails(): ProblemDetails {
    return {
      type: this.type,
      title: this.title,
      detail: this.detail,
      instance: this.instance,
      status: this.status,
      suggestion: this.suggestion,
      documentation: this.documentation
    };
  }
}
