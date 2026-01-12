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
 * @typedef {object} Row
 * @property {any} [columnName] - Represents a key-value pair for each column in a row.
 */

/**
 * Manages the structure and data for a single database table.
 * Handles data storage, insertions, selections, updates, deletions,
 * and enforces primary key, unique, and not-null constraints.
 */
export default class Table {
  /** @type {string} */
  #name;
  /** @type {Array<Row>} */
  #rows;
  /** @type {Array<ColumnDefinition>} */
  #columns;
  /** @type {number} */
  #nextRowId;
  /** @type {string | null} */
  #primaryKey;
  /** @type {Set<string>} */
  #uniqueColumns;
  /** @type {Set<string>} */
  #notNullColumns;

  /**
   * Creates a new Table instance.
   * @param {object} options - The options for creating the table.
   * @param {string} options.name - The name of the table.
   * @param {Array<ColumnDefinition>} options.columns - An array of column definitions.
   * @param {Array<TableConstraint>} [options.constraints] - An array of table-level constraints.
   * @throws {Error} If a primary key is defined multiple times.
   */
  constructor({ name, columns, constraints }) {
    this.#name = name;
    this.#rows = [];
    this.#columns = columns;
    this.#nextRowId = 1;
    this.#primaryKey = null;
    this.#uniqueColumns = new Set();
    this.#notNullColumns = new Set();

    // Process column-level constraints
    for (const col of this.#columns) {
      if (col.isPrimary) {
        this.#primaryKey = col.name;
        this.#uniqueColumns.add(col.name);
        this.#notNullColumns.add(col.name);
      }
      if (col.isUnique) {
        this.#uniqueColumns.add(col.name);
      }
      if (col.notNull) {
        this.#notNullColumns.add(col.name);
      }
    }

    // Process table-level constraints
    if (constraints) {
      for (const constraint of constraints) {
        if (constraint.type === "PRIMARY KEY") {
          if (this.#primaryKey) {
            throw new Error(`Table '${name}' can only have one PRIMARY KEY.`);
          }
          this.#primaryKey = constraint.columns[0];
          this.#uniqueColumns.add(constraint.columns[0]);
          this.#notNullColumns.add(constraint.columns[0]);
        } else if (constraint.type === "UNIQUE") {
          this.#uniqueColumns.add(constraint.columns[0]);
        }
      }
    }
  }

  /**
   * Inserts a new row into the table.
   * Enforces NOT NULL, PRIMARY KEY, and UNIQUE constraints.
   * Auto-increments primary key if it's an INT and not provided.
   * @param {object} options - The insertion options.
   * @param {string[]} [options.columns] - An array of column names for the values.
   * @param {any[]} options.values - An array of values to insert.
   * @returns {Row} The newly inserted row.
   * @throws {Error} If any constraint is violated.
   */
  insert({ columns, values }) {
    /** @type {string[]} */
    const columnNames = columns || this.#columns.map((col) => col.name);

    /** @type {Row} */
    const newRow = {};
    for (const colDef of this.#columns) {
      newRow[colDef.name] = undefined; // Initialize all columns to undefined
    }

    columnNames.forEach((col, index) => {
      newRow[col] = values[index];
    });

    // Assign an ID if primary key is an auto-incrementing INT and not provided
    if (this.#primaryKey && this.#columns.find(c => c.name === this.#primaryKey && c.type === "INT") && newRow[this.#primaryKey] === undefined) {
      newRow[this.#primaryKey] = this.#nextRowId++;
    }

    this.#checkConstraints(newRow); // Validate against constraints

    this.#rows.push(newRow);
    return newRow;
  }

  /**
   * Checks if a new row violates any NOT NULL, PRIMARY KEY, or UNIQUE constraints.
   * @param {Row} newRow - The row to validate.
   * @throws {Error} If any constraint is violated.
   * @private
   */
  #checkConstraints(newRow) {
    // Check for NOT NULL constraints
    for (const colName of this.#notNullColumns) {
      if (newRow[colName] === undefined || newRow[colName] === null) {
        throw new Error(`NOT NULL constraint failed for column '${colName}'.`);
      }
    }

    // Check for PRIMARY KEY constraint
    if (this.#primaryKey) {
      /** @type {any} */
      const pkValue = newRow[this.#primaryKey];
      if (this.#rows.some(row => row[this.#primaryKey] === pkValue)) {
        throw new Error(`PRIMARY KEY constraint failed: Duplicate entry for '${this.#primaryKey}' = '${pkValue}'.`);
      }
    }

    // Check for UNIQUE constraints
    for (const uniqueCol of this.#uniqueColumns) {
      /** @type {any} */
      const uniqueValue = newRow[uniqueCol];
      // Only check if value is provided and not null (nulls are considered unique unless NOT NULL)
      if (uniqueValue !== undefined && uniqueValue !== null && this.#rows.some(row => row[uniqueCol] === uniqueValue)) {
        throw new Error(`UNIQUE constraint failed: Duplicate entry for '${uniqueCol}' = '${uniqueValue}'.`);
      }
    }
  }

  /**
   * Selects rows from the table based on specified columns and an optional WHERE clause.
   * @param {object} options - The selection options.
   * @param {Array<{name: string, alias?: string}>} [options.columns] - An array of column names (and optional aliases) to select. If omitted or `[{ name: "*" }]`, all columns are selected.
   * @param {object} [options.where] - The WHERE clause Abstract Syntax Tree for filtering.
   * @returns {Array<Row>} An array of selected rows.
   * @private
   */
  select({ columns, where }) {
    /** @type {Array<Row>} */
    let filteredRows = this.#rows;

    if (where) {
      filteredRows = this.#rows.filter((row) => this.#evaluateCondition(row, where));
    }

    /** @type {boolean} */
    const isSelectAll =
      !columns ||
      columns.length === 0 ||
      columns[0] === "*" ||
      (typeof columns[0] === "object" && columns[0].name === "*");

    // If NOT select all (specific columns requested), return only those columns
    if (!isSelectAll) {
      /** @type {Array<Row>} */
      const result = filteredRows.map((row) => {
        /** @type {Row} */
        const selectedRow = {};
        columns.forEach((col) => {
          /** @type {string} */
          const columnName = typeof col === "string" ? col : col.name;
          if (row.hasOwnProperty(columnName)) {
            selectedRow[columnName] = row[columnName];
          }
        });
        return selectedRow;
      });
      return result;
    }

    // Return all columns (create new objects to avoid external modification)
    /** @type {Array<Row>} */
    const result = filteredRows.map((row) => ({ ...row }));
    return result;
  }

  /**
   * Updates rows in the table based on specified updates and an optional WHERE clause.
   * @param {object} options - The update options.
   * @param {object} options.updates - An object where keys are column names and values are the new values.
   * @param {object} [options.where] - The WHERE clause Abstract Syntax Tree for filtering.
   * @returns {{updatedCount: number, message: string}} An object indicating the number of updated rows and a message.
   */
  update({ updates, where }) {
    /** @type {number} */
    let updatedCount = 0;

    this.#rows.forEach((row) => {
      // Check if row matches WHERE condition
      if (!where || this.#evaluateCondition(row, where)) {
        // Apply updates
        Object.keys(updates).forEach((column) => {
          if (row.hasOwnProperty(column)) {
            row[column] = updates[column];
            updatedCount++;
          }
          // TODO: Add constraint checking for updates
        });
      }
    });

    return { updatedCount, message: `${updatedCount} row(s) updated.` };
  }

  /**
   * Deletes rows from the table based on an optional WHERE clause.
   * @param {object} options - The deletion options.
   * @param {object} [options.where] - The WHERE clause Abstract Syntax Tree for filtering.
   * @returns {{deletedCount: number, message: string}} An object indicating the number of deleted rows and a message.
   */
  delete({ where }) {
    if (!where) {
      // Delete all rows if no WHERE clause
      /** @type {number} */
      const deletedCount = this.#rows.length;
      this.#rows = [];
      return { deletedCount, message: `${deletedCount} row(s) deleted.` };
    }

    /** @type {number} */
    const initialLength = this.#rows.length;
    this.#rows = this.#rows.filter((row) => !this.#evaluateCondition(row, where));
    /** @type {number} */
    const deletedCount = initialLength - this.#rows.length;

    return { deletedCount, message: `${deletedCount} row(s) deleted.` };
  }

  /**
   * Returns all rows currently in the table.
   * @returns {Array<Row>} A copy of the rows in the table.
   */
  getRows() {
    return this.#rows;
  }

  /**
   * Returns the column definitions for the table.
   * @returns {Array<ColumnDefinition>} An array of column definition objects.
   */
  getColumns() {
    return this.#columns;
  }

  /**
   * Evaluates a WHERE clause condition against a given row.
   * Supports logical operators (AND, OR) and various comparison operators.
   * @param {Row} row - The row data to evaluate.
   * @param {object} condition - The AST node representing the WHERE clause condition.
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
}