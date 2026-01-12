/**
 * @typedef {object} Token
 * @property {string} type - The type of the token (e.g., "KEYWORD", "IDENTIFIER", "STRING", "NUMBER").
 * @property {string} value - The raw value of the token.
 */

import { KEYWORDS } from "../constants.js";

/**
 * A lexical analyzer (lexer) for SQL queries.
 * Converts an SQL string into a stream of tokens.
 */
export default class Lexer {
  /**
   * Tokenizes an SQL query string into an array of token objects.
   * Each token has a `type` (e.g., 'KEYWORD', 'IDENTIFIER', 'OPERATOR', 'PUNCTUATION')
   * and a `value`.
   * @param {string} sql - The SQL query string to tokenize.
   * @returns {Array<Token>} An array of token objects.
   * @throws {Error} If an unrecognized character is encountered in the SQL string.
   */
  tokenize(sql) {
    /** @type {Array<Token>} */
    const tokens = [];
    /** @type {number} */
    let i = 0;

    while (i < sql.length) {
      /** @type {string} */
      const char = sql[i];

      // Skip whitespace
      if (/\s/.test(char)) {
        i++;
        continue;
      }

      // Punctuation (single char)
      if (/[(),;]/.test(char)) {
        tokens.push({ type: "PUNCTUATION", value: char });
        i++;
        continue;
      }

      // Operators (1-2 chars)
      if (/[=<>!*]/.test(char)) {
        /** @type {string} */
        const next = sql[i + 1];
        /** @type {string} */
        const op = next === "=" && char !== "*" ? char + next : char;
        tokens.push({ type: "OPERATOR", value: op });
        i += op.length;
        continue;
      }

      // String literals
      if (char === "'") {
        /** @type {string} */
        let value = "";
        i++; // Skip opening quote
        while (i < sql.length && sql[i] !== "'") {
          // Handle escaped quotes
          if (sql[i] === "'" && sql[i + 1] === "'") {
            value += "'";
            i += 2;
          } else {
            value += sql[i];
            i++;
          }
        }
        i++; // Skip closing quote
        tokens.push({ type: "STRING", value });
        continue;
      }

      // Numbers
      if (/\d/.test(char)) {
        /** @type {string} */
        let value = "";
        while (i < sql.length && /\d/.test(sql[i])) {
          value += sql[i];
          i++;
        }
        tokens.push({ type: "NUMBER", value: parseInt(value, 10) });
        continue;
      }

      // Quoted identifiers
      if (char === "`" || char === '"') {
        /** @type {string} */
        let value = "";
        i++; // Skip opening quote
        while (i < sql.length && sql[i] !== char) {
          value += sql[i];
          i++;
        }
        i++; // Skip closing quote
        tokens.push({ type: "IDENTIFIER", value });
        continue;
      }

      // Keywords, booleans, and identifiers
      if (/[a-zA-Z_]/.test(char)) {
        /** @type {string} */
        let value = "";
        while (i < sql.length && /[a-zA-Z0-9_.]/.test(sql[i])) {
          value += sql[i];
          i++;
        }

        /** @type {string} */
        const upper = value.toUpperCase();

        if (KEYWORDS.includes(upper)) {
          tokens.push({ type: "KEYWORD", value: upper });
        } else if (upper === "TRUE" || upper === "FALSE") {
          tokens.push({ type: "BOOLEAN", value: upper === "TRUE" });
        } else {
          tokens.push({ type: "IDENTIFIER", value });
        }
        continue;
      }

      throw new Error(`Unrecognized character: ${char}`);
    }

    return tokens;
  }
}