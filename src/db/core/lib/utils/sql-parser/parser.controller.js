import Lexer from "./lexer.js";

/**
 * Simplified SQL parser that builds an AST from tokens.
 */
export default class Parser {
  #lexer;
  #tokens;
  #pos;
  constructor(lexer = new Lexer(), tokens = [], pos = 0) {
    this.#lexer = lexer;
    this.#tokens = tokens;
    this.#pos = pos;
  }

  parse(sql) {
    this.#tokens = this.#lexer.tokenize(sql);
    this.#pos = 0;

    if (this.#tokens.length === 0) return null;

    const cmd = this.#peek().value.toUpperCase();
    const parsers = {
      CREATE: () => this.#parseCreate(),
      INSERT: () => this.#parseInsert(),
      SELECT: () => this.#parseSelect(),
      UPDATE: () => this.#parseUpdate(),
      DELETE: () => this.#parseDelete(),
    };

    if (!parsers[cmd]) throw new Error(`Unsupported command: ${cmd}`);
    return parsers[cmd]();
  }

  // --- Token Helpers ---

  #peek() {
    return this.#tokens[this.#pos];
  }

  #consume(type, value) {
    const token = this.#tokens[this.#pos];
    if (!token) {
      throw new Error(`Unexpected end. Expected ${value || type}`);
    }
    if (token.type !== type || (value && token.value.toUpperCase() !== value.toUpperCase())) {
      throw new Error(`Expected ${type} '${value || ""}', got ${token.type} '${token.value}'`);
    }
    this.#pos++;
    return token;
  }

  #match(type, value) {
    const token = this.#peek();
    return token && token.type === type && (!value || token.value.toUpperCase() === value.toUpperCase());
  }

  #tryConsume(type, value) {
    return this.#match(type, value) ? this.#consume(type, value) : null;
  }

  // --- Value Parsing ---

  #parseValue() {
    const token = this.#peek();
    if (token.type === "STRING" || token.type === "NUMBER" || token.type === "BOOLEAN") {
      return this.#consume(token.type).value;
    }
    if (this.#tryConsume("KEYWORD", "NULL")) {
      return null;
    }
    throw new Error(`Unexpected token: ${token.type} (${token.value})`);
  }

  #parseList(delimiter = ",") {
    const items = [];
    do {
      items.push(this.#consume("IDENTIFIER").value);
    } while (this.#tryConsume("PUNCTUATION", delimiter));
    return items;
  }

  #parseValueList() {
    const values = [];
    do {
      values.push(this.#parseValue());
    } while (this.#tryConsume("PUNCTUATION", ","));
    return values;
  }

  // --- Statement Parsers ---

  #parseCreate() {
    this.#consume("KEYWORD", "CREATE");
    this.#consume("KEYWORD", "TABLE");
    const table = this.#consume("IDENTIFIER").value;
    this.#consume("PUNCTUATION", "(");

    const columns = [];
    const constraints = [];

    while (!this.#tryConsume("PUNCTUATION", ")")) {
      if (columns.length > 0 || constraints.length > 0) {
        this.#consume("PUNCTUATION", ",");
      }

      // Table-level constraints
      if (this.#match("KEYWORD", "PRIMARY")) {
        this.#consume("KEYWORD", "PRIMARY");
        this.#consume("KEYWORD", "KEY");
        this.#consume("PUNCTUATION", "(");
        const cols = [this.#consume("IDENTIFIER").value];
        this.#consume("PUNCTUATION", ")");
        constraints.push({ type: "PRIMARY KEY", columns: cols });
      } else if (this.#match("KEYWORD", "UNIQUE")) {
        this.#consume("KEYWORD", "UNIQUE");
        this.#consume("PUNCTUATION", "(");
        const cols = [this.#consume("IDENTIFIER").value];
        this.#consume("PUNCTUATION", ")");
        constraints.push({ type: "UNIQUE", columns: cols });
      } else {
        // Column definition
        const name = this.#consume("IDENTIFIER").value;
        const type = this.#consume("KEYWORD").value;

        let isPrimary = false;
        let isUnique = false;
        let notNull = false;

        if (this.#tryConsume("KEYWORD", "PRIMARY")) {
          this.#consume("KEYWORD", "KEY");
          isPrimary = isUnique = notNull = true;
        }
        if (this.#tryConsume("KEYWORD", "UNIQUE")) {
          isUnique = true;
        }
        if (this.#tryConsume("KEYWORD", "NOT")) {
          this.#consume("KEYWORD", "NULL");
          notNull = true;
        }

        columns.push({ name, type, isPrimary, isUnique, notNull });
      }
    }

    return { type: "CREATE", table, columns, constraints };
  }

  #parseInsert() {
    this.#consume("KEYWORD", "INSERT");
    this.#consume("KEYWORD", "INTO");
    const table = this.#consume("IDENTIFIER").value;

    let columns = null;
    if (this.#tryConsume("PUNCTUATION", "(")) {
      columns = this.#parseList();
      this.#consume("PUNCTUATION", ")");
    }

    this.#consume("KEYWORD", "VALUES");
    this.#consume("PUNCTUATION", "(");
    const values = this.#parseValueList();
    this.#consume("PUNCTUATION", ")");

    return { type: "INSERT", table, columns, values };
  }

  #parseSelect() {
    this.#consume("KEYWORD", "SELECT");

    const columns = [];
    while (!this.#match("KEYWORD", "FROM")) {
      if (this.#tryConsume("OPERATOR", "*")) {
        columns.push({ name: "*" });
      } else {
        const name = this.#consume("IDENTIFIER").value;
        const alias = this.#tryConsume("KEYWORD", "AS") ? this.#consume("IDENTIFIER").value : null;
        columns.push(alias ? { name, alias } : { name });
      }
      if (!this.#match("KEYWORD", "FROM")) {
        this.#consume("PUNCTUATION", ",");
      }
    }

    this.#consume("KEYWORD", "FROM");
    const table = this.#consume("IDENTIFIER").value;

    const joins = [];
    if (this.#tryConsume("KEYWORD", "JOIN")) {
      const joinTable = this.#consume("IDENTIFIER").value;
      this.#consume("KEYWORD", "ON");
      const left = this.#consume("IDENTIFIER").value;
      this.#consume("OPERATOR", "=");
      const right = this.#consume("IDENTIFIER").value;
      joins.push({ type: "INNER", table: joinTable, on: { left, right } });
    }

    const where = this.#tryConsume("KEYWORD", "WHERE") ? this.#parseWhere() : null;

    return { type: "SELECT", columns, table, joins, where };
  }

  #parseUpdate() {
    this.#consume("KEYWORD", "UPDATE");
    const table = this.#consume("IDENTIFIER").value;
    this.#consume("KEYWORD", "SET");

    const updates = {};
    do {
      const col = this.#consume("IDENTIFIER").value;
      this.#consume("OPERATOR", "=");
      updates[col] = this.#parseValue();
    } while (this.#tryConsume("PUNCTUATION", ","));

    const where = this.#tryConsume("KEYWORD", "WHERE") ? this.#parseWhere() : null;

    return { type: "UPDATE", table, updates, where };
  }

  #parseDelete() {
    this.#consume("KEYWORD", "DELETE");
    this.#consume("KEYWORD", "FROM");
    const table = this.#consume("IDENTIFIER").value;
    const where = this.#tryConsume("KEYWORD", "WHERE") ? this.#parseWhere() : null;
    return { type: "DELETE", table, where };
  }

  #parseWhere() {
    return this.#parseOr();
  }

  #parseOr() {
    let left = this.#parseAnd();

    while (this.#match("KEYWORD", "OR")) {
      this.#consume("KEYWORD", "OR");
      const right = this.#parseAnd();
      left = { type: "OR", left, right };
    }

    return left;
  }

  #parseAnd() {
    let left = this.#parsePrimary();

    while (this.#match("KEYWORD", "AND")) {
      this.#consume("KEYWORD", "AND");
      const right = this.#parsePrimary();
      left = { type: "AND", left, right };
    }

    return left;
  }

  #parsePrimary() {
    if (this.#tryConsume("PUNCTUATION", "(")) {
      const expr = this.#parseOr();
      this.#consume("PUNCTUATION", ")");
      return expr;
    }
    return this.#parseCondition();
  }

  #parseCondition() {
    const column = this.#consume("IDENTIFIER").value;
    const operator = this.#consume("OPERATOR").value;
    const value = this.#parseValue();
    return { column, operator, value };
  }
}
