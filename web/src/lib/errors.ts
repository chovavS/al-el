/**
 * A problem with the server's own configuration - a missing environment
 * variable, a database that is down or has no tables - rather than something
 * the visitor typed.
 *
 * The message is written for the person looking at the page: one short, useful
 * sentence with no secrets, connection strings or stack traces in it.
 */
export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}
