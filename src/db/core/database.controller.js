import Parser from "./lib/utils/sql-parser/index.js";
import Table from "./lib/table.definition.js";
import Executor from "./lib/utils/query-executor/index.js";
import db from "./db.js";

export default class Database {
  #tables;
  #parser;
  #executor;
  constructor(tables = new Map(), parser = new Parser(), executor = new Executor(this)) {
    this.#tables = tables;
    this.#parser = parser;
    this.#executor = executor;
  }

  // The main query interface for the database
  query(sql) {
    const parsed = this.#parser.parse(sql);
    console.log(`Parsing Query`);
    return this.#executor.execute(parsed);
  }
  /**
   * Creates a new table in the database.
   *
   * @param {Object} args The table creation options.
   * @param {string} args.name The name of the table to create.
   * @param {Array<{name: string, type: string, isPrimary: boolean, isUnique: boolean, notNull: boolean}>} args.columns An array of column definition objects.
   * @param {Array<{type: string, columns: Array<string>}>} args.constraints An array of table-level constraint objects.
   * @returns {string} A confirmation message indicating that the table was created.
   * @throws {Error} If a table with the same name already exists.
   * @example
   * ```js
   * {
   *   name: "tasks",
   *   columns: [
   *     { name: "id", type: "INT", isPrimary: true, isUnique: true, notNull: true },
   *     { name: "title", type: "TEXT", isPrimary: false, isUnique: false, notNull: true },
   *     { name: "done", type: "BOOLEAN", isPrimary: false, isUnique: true, notNull: false }
   *   ],
   *   constraints: [
   *     { type: "PRIMARY KEY", columns: ["id"] }
   *   ]
   * };
   * ```
   */
  create({ name, columns, constraints }) {
    console.log(`Creating table '${name}'`);

    if (this.#tables.has(name)) {
      throw new Error(`Table '${name}' already exists.`);
    }

    // Pass an object to Table constructor
    const table = new Table({ name, columns, constraints });
    this.#tables.set(name, table);

    console.log(`Table '${name}' created.`);
    return `Table '${name}' created.`;
  }

  /**
   * Inserts a new row into a table.
   *
   * @param {Object} args The row insertion options.
   * @param {string} args.name The name of the table to insert into.
   * @param {Array<{id: integer, title: string, done: boolean}>} args.columns An array of column names to insert values into.
   * @param {Array<any>} args.values An array of values corresponding to the columns.
   * @returns {Object} The inserted row, including any auto-generated fields (e.g., IDs).
   * @throws {Error} If the specified table does not exist.
   * @example
   * ```js
   * {
   *   name: "tasks",
   *   columns: ["id", "title", "done"],
   *   values: [1, "Send report", false]
   * };
   * ```
   */
  insert({ name, columns, values }) {
    console.log(`Inserting into table '${name}'`);

    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    // Use the public getter method to access rows
    console.log(`Current rows in table '${name}':`, table.getRows());

    return table.insert(columns, values);
  }

  // Selects rows from a table.
  select() {}
  // Updates rows in a table.
  update() {}
  // Deletes rows from a table.
  delete() {}
}
