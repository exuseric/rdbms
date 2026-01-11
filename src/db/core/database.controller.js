import Parser from "./lib/utils/sql-parser/parser.controller.js";
import Table from "./lib/table.definition.js";
import Executor from "./lib/utils/query-executor/executor.controller.js";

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
    // TODO: Fix adding rows with duplicate ids
    console.log(`Inserting into table '${name}'`);

    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    // Use the public getter method to access rows
    console.log(`Current rows in table '${name}':`, table.getRows());

    return table.insert({ columns, values });
  }

  // Selects rows from a table.
  select({ name, columns, joins, where }) {
    console.log(`Selecting from table '${name}'`);

    const mainTable = this.#tables.get(name);
    if (!mainTable) {
      throw new Error(`Table '${name}' not found.`);
    }

    // If no joins, use the simpler table.select method.
    if (!joins || joins.length === 0) {
      const results = mainTable.select({ columns, where });
      console.log(`Selected ${results.length} row(s) from '${name}'`);
      return results;
    }

    // --- JOIN LOGIC ---

    // Start with rows from the main table, with prefixed columns
    let workingRows = mainTable.getRows().map((row) => {
      const prefixedRow = {};
      for (const colName in row) {
        prefixedRow[`${name}.${colName}`] = row[colName];
      }
      return prefixedRow;
    });

    // Process joins sequentially
    for (const join of joins) {
      const joinTable = this.#tables.get(join.table);
      if (!joinTable) {
        throw new Error(`Join table '${join.table}' not found.`);
      }

      const nextWorkingRows = [];
      const joinTableRows = joinTable.getRows();

      const rightOnCol = join.on.right.split(".")[1];

      for (const leftRow of workingRows) {
        for (const rightRow of joinTableRows) {
          const leftValue = leftRow[join.on.left];
          const rightValue = rightRow[rightOnCol];

          if (leftValue === rightValue) {
            const newRow = { ...leftRow };
            for (const colName in rightRow) {
              newRow[`${join.table}.${colName}`] = rightRow[colName];
            }
            nextWorkingRows.push(newRow);
          }
        }
      }
      workingRows = nextWorkingRows;
    }

    let filteredRows = workingRows;
    if (where) {
      filteredRows = workingRows.filter((row) => this.#evaluateCondition(row, where));
    }

    // Final column selection
    const isSelectAll = !columns || columns.length === 0 || columns[0].name === "*";
    if (isSelectAll) {
      return filteredRows;
    }

    const result = filteredRows.map((row) => {
      const selectedRow = {};
      columns.forEach((col) => {
        const columnName = col.name;
        if (row.hasOwnProperty(columnName)) {
          selectedRow[columnName] = row[columnName];
        } else {
          const matchingKeys = Object.keys(row).filter((key) => key.endsWith(`.${columnName}`));
          if (matchingKeys.length === 1) {
            selectedRow[columnName] = row[matchingKeys[0]];
          } else if (matchingKeys.length > 1) {
            throw new Error(`Column '${columnName}' is ambiguous.`);
          }
        }
      });
      return selectedRow;
    });

    console.log(`Selected ${result.length} row(s) after join.`);
    return result;
  }

  #evaluateCondition(row, condition) {
    if (!condition) return true;

    if (condition.type === "AND") {
      return this.#evaluateCondition(row, condition.left) && this.#evaluateCondition(row, condition.right);
    }

    if (condition.type === "OR") {
      return this.#evaluateCondition(row, condition.left) || this.#evaluateCondition(row, condition.right);
    }

    const { column, operator, value } = condition;
    const rowValue = row[column];

    switch (operator) {
      case "=":
      case "==":
        return rowValue == value;
      case "!=":
      case "<>":
        return rowValue != value;
      case ">":
        return rowValue > value;
      case ">=":
        return rowValue >= value;
      case "<":
        return rowValue < value;
      case "<=":
        return rowValue <= value;
      case "LIKE":
        const pattern = value.replace(/%/g, ".*");
        return new RegExp(pattern, "i").test(String(rowValue));
      case "IN":
        return Array.isArray(value) && value.includes(rowValue);
      case "IS NULL":
        return rowValue === null || rowValue === undefined;
      case "IS NOT NULL":
        return rowValue !== null && rowValue !== undefined;
      default:
        return false;
    }
  }

  // Updates rows in a table.
  update({ name, updates, where }) {
    console.log(`Updating table '${name}'`);

    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    const result = table.update({ updates, where });
    console.log(result.message);

    return result;
  }

  // Deletes rows from a table
  delete({ name, where }) {
    console.log(`Deleting from table '${name}'`);

    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    const result = table.delete({ where });
    console.log(result.message);

    return result;
  }
}
