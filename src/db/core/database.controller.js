/**
 * @typedef {object} ColumnDefinition
 * @property {string} name - The name of the column.
 * @property {string} type - The SQL type of the column (e.g., "INT", "TEXT", "BOOLEAN").
 * @property {boolean} [isPrimary] - True if the column is part of the primary key.
 * @property {boolean} [isUnique] - True if the column has a unique constraint.
 * @property {boolean} [notNull] - True if the column has a not-null constraint.
 */

/**
 * @typedef {object} TableConstraint
 * @property {string} type - The type of the constraint (e.g., "PRIMARY KEY", "UNIQUE").
 * @property {string[]} columns - An array of column names involved in the constraint.
 */

/**
 * @typedef {object} ASTNode
 * @property {string} type - The type of the AST node (e.g., "SELECT", "INSERT", "WHERE", "AND", "OR").
 * @property {*} [value] - The value associated with the node.
 * @property {string} [column] - The column name for conditions.
 * @property {string} [operator] - The operator for conditions.
 * @property {ASTNode} [left] - The left-hand side of a logical operation.
 * @property {ASTNode} [right] - The right-hand side of a logical operation.
 */

import Parser from "./lib/utils/sql-parser/parser.controller.js";
import Table from "./lib/table.definition.js";
import Executor from "./lib/utils/query-executor/executor.controller.js";

/**
 * Represents the main database system, managing tables and executing SQL queries.
 * It acts as the central orchestrator, delegating tasks to the parser, executor, and table instances.
 */
export default class Database {
  /** @type {Map<string, Table>} */
  #tables;
  /** @type {Parser} */
  #parser;
  /** @type {Executor} */
  #executor;

  /**
   * Creates an instance of the Database.
   * @param {Map<string, Table>} [tables=new Map()] - A map to store table instances, keyed by table name.
   * @param {Parser} [parser=new Parser()] - The SQL parser instance.
   * @param {Executor} [executor=new Executor(this)] - The query executor instance.
   */
  constructor(tables = new Map(), parser = new Parser(), executor = new Executor(this)) {
    this.#tables = tables;
    this.#parser = parser;
    this.#executor = executor;
  }

  /**
   * The main query interface for the database. Parses and executes a given SQL string.
   * @param {string} sql - The SQL query string to execute.
   * @returns {any} The result of the query execution.
   * @throws {Error} If the SQL query is invalid or an unsupported command is encountered.
   */
  query(sql) {
    /** @type {ASTNode} */
    const parsed = this.#parser.parse(sql);
    return this.#executor.execute(parsed);
  }

  /**
   * Creates a new table in the database.
   *
   * @param {object} args - The table creation options.
   * @param {string} args.name - The name of the table to create.
   * @param {Array<ColumnDefinition>} args.columns - An array of column definition objects.
   * @param {Array<TableConstraint>} [args.constraints] - An array of table-level constraint objects.
   * @returns {string} A confirmation message indicating that the table was created.
   * @throws {Error} If a table with the same name already exists.
   */
  create({ name, columns, constraints }) {
    if (this.#tables.has(name)) {
      throw new Error(`Table '${name}' already exists.`);
    }

    /** @type {Table} */
    const table = new Table({ name, columns, constraints });
    this.#tables.set(name, table);

    return `Table '${name}' created.`;
  }

  /**
   * Inserts a new row into a table.
   *
   * @param {object} args - The row insertion options.
   * @param {string} args.name - The name of the table to insert into.
   * @param {string[]} [args.columns] - An array of column names to insert values into. If not provided, values are inserted into all columns in order.
   * @param {any[]} args.values - An array of values corresponding to the columns.
   * @returns {object} The inserted row, including any auto-generated fields (e.g., IDs).
   * @throws {Error} If the specified table does not exist, or if constraints are violated.
   */
  insert({ name, columns, values }) {
    /** @type {Table} */
    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    return table.insert({ columns, values });
  }

  /**
   * Selects rows from a table, supporting joins and WHERE clauses.
   * @param {object} args - The selection options.
   * @param {string} args.name - The name of the main table to select from.
   * @param {Array<{name: string, alias?: string}>} [args.columns] - An array of column names (and optional aliases) to select. If omitted or `[{ name: "*" }]`, all columns are selected.
   * @param {Array<{type: string, table: string, on: {left: string, right: string}}>} [args.joins] - An array of join objects describing the tables to join and the ON condition.
   * @param {ASTNode} [args.where] - The WHERE clause Abstract Syntax Tree for filtering.
   * @returns {Array<object>} An array of selected rows.
   * @throws {Error} If a specified table is not found, or if column names are ambiguous after a join.
   */
  select({ name, columns, joins, where }) {
    /** @type {Table} */
    const mainTable = this.#tables.get(name);
    if (!mainTable) {
      throw new Error(`Table '${name}' not found.`);
    }

    // If no joins, use the simpler table.select method.
    if (!joins || joins.length === 0) {
      /** @type {Array<object>} */
      const results = mainTable.select({ columns, where });
      return results;
    }

    // --- JOIN LOGIC ---

    /** @type {Array<object>} */
    let workingRows = mainTable.getRows().map((row) => {
      /** @type {object} */
      const prefixedRow = {};
      for (const colName in row) {
        prefixedRow[`${name}.${colName}`] = row[colName];
      }
      return prefixedRow;
    });

    // Process joins sequentially
    for (const join of joins) {
      /** @type {Table} */
      const joinTable = this.#tables.get(join.table);
      if (!joinTable) {
        throw new Error(`Join table '${join.table}' not found.`);
      }

      /** @type {Array<object>} */
      const nextWorkingRows = [];
      /** @type {Array<object>} */
      const joinTableRows = joinTable.getRows();

      /** @type {string} */
      const rightOnCol = join.on.right.split(".")[1];

      for (const leftRow of workingRows) {
        for (const rightRow of joinTableRows) {
          /** @type {any} */
          const leftValue = leftRow[join.on.left];
          /** @type {any} */
          const rightValue = rightRow[rightOnCol];

          if (leftValue === rightValue) {
            /** @type {object} */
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

    /** @type {Array<object>} */
    let filteredRows = workingRows;
    if (where) {
      filteredRows = workingRows.filter((row) => this.#evaluateCondition(row, where));
    }

    // Final column selection
    /** @type {boolean} */
    const isSelectAll = !columns || columns.length === 0 || columns[0].name === "*";
    if (isSelectAll) {
      return filteredRows;
    }

    /** @type {Array<object>} */
    const result = filteredRows.map((row) => {
      /** @type {object} */
      const selectedRow = {};
      columns.forEach((col) => {
        /** @type {string} */
        const columnName = col.name;
        if (row.hasOwnProperty(columnName)) {
          selectedRow[columnName] = row[columnName];
        } else {
          /** @type {string[]} */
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

    return result;
  }

  /**
   * Evaluates a WHERE clause condition against a given row.
   * Supports logical operators (AND, OR) and various comparison operators.
   * @param {object} row - The row data to evaluate.
   * @param {ASTNode} condition - The AST node representing the WHERE clause condition.
   * @returns {boolean} True if the row satisfies the condition, false otherwise.
   * @private
   */
  #evaluateCondition(row, condition) {
    if (!condition) return true;

    if (condition.type === "AND") {
      return this.#evaluateCondition(row, condition.left) && this.#evaluateCondition(row, condition.right);
    }

    if (condition.type === "OR") {
      return this.#evaluateCondition(row, condition.left) || this.#evaluateCondition(row, condition.right);
    }

    /** @type {{column: string, operator: string, value: any}} */
    const { column, operator, value } = condition;
    /** @type {any} */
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
        /** @type {string} */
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

  /**
   * Updates rows in a table based on a WHERE clause.
   * @param {object} args - The update options.
   * @param {string} args.name - The name of the table to update.
   * @param {object} args.updates - An object where keys are column names and values are the new values.
   * @param {ASTNode} [args.where] - The WHERE clause Abstract Syntax Tree for filtering.
   * @returns {{updatedCount: number, message: string}} An object indicating the number of updated rows and a message.
   * @throws {Error} If the specified table does not exist.
   */
  update({ name, updates, where }) {
    /** @type {Table} */
    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    /** @type {{updatedCount: number, message: string}} */
    const result = table.update({ updates, where });
    return result;
  }

  /**
   * Deletes rows from a table based on a WHERE clause.
   * @param {object} args - The deletion options.
   * @param {string} args.name - The name of the table to delete from.
   * @param {ASTNode} [args.where] - The WHERE clause Abstract Syntax Tree for filtering.
   * @returns {{deletedCount: number, message: string}} An object indicating the number of deleted rows and a message.
   * @throws {Error} If the specified table does not exist.
   */
  delete({ name, where }) {
    /** @type {Table} */
    const table = this.#tables.get(name);

    if (!table) {
      throw new Error(`Table '${name}' not found.`);
    }

    /** @type {{deletedCount: number, message: string}} */
    const result = table.delete({ where });
    return result;
  }
}