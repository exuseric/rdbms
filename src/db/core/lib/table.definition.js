export default class Table {
  // Creates a new Table instance.
  #name;
  #rows;
  #columns;
  #nextRowId;
  #primaryKey;
  #uniqueColumns;
  #notNullColumns;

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

  // Inserts a new row into the table.
  insert({ columns, values }) {
    // If columns not specified, use all columns in order
    const columnNames = columns || this.#columns.map((col) => col.name);

    const newRow = {};
    for (const colDef of this.#columns) {
      newRow[colDef.name] = undefined; // Initialize all columns to undefined
    }

    columnNames.forEach((col, index) => {
      newRow[col] = values[index];
    });

    // Assign an ID if primary key is an auto-incrementing ID and not provided
    if (this.#primaryKey && this.#columns.find(c => c.name === this.#primaryKey && c.type === "INT") && newRow[this.#primaryKey] === undefined) {
      newRow[this.#primaryKey] = this.#nextRowId++;
    }

    this.#checkConstraints(newRow); // Validate against constraints

    this.#rows.push(newRow);
    return newRow;
  }

  #checkConstraints(newRow) {
    // Check for NOT NULL constraints
    for (const colName of this.#notNullColumns) {
      if (newRow[colName] === undefined || newRow[colName] === null) {
        throw new Error(`NOT NULL constraint failed for column '${colName}'.`);
      }
    }

    // Check for PRIMARY KEY constraint
    if (this.#primaryKey) {
      const pkValue = newRow[this.#primaryKey];
      if (this.#rows.some(row => row[this.#primaryKey] === pkValue)) {
        throw new Error(`PRIMARY KEY constraint failed: Duplicate entry for '${this.#primaryKey}' = '${pkValue}'.`);
      }
    }

    // Check for UNIQUE constraints
    for (const uniqueCol of this.#uniqueColumns) {
      const uniqueValue = newRow[uniqueCol];
      if (uniqueValue !== undefined && uniqueValue !== null && this.#rows.some(row => row[uniqueCol] === uniqueValue)) {
        throw new Error(`UNIQUE constraint failed: Duplicate entry for '${uniqueCol}' = '${uniqueValue}'.`);
      }
    }
  }


  // Selects rows from the table
  // Selects rows from the table
  select({ columns, where }) {
    console.log("Table.select called with columns:", columns, "where:", where);

    let filteredRows = this.#rows;

    if (where) {
      filteredRows = this.#rows.filter((row) => this.#evaluateCondition(row, where));
    }

    console.log("Filtered rows:", filteredRows);

    const isSelectAll =
      !columns ||
      columns.length === 0 ||
      columns[0] === "*" ||
      (typeof columns[0] === "object" && columns[0].name === "*");

    console.log({ isSelectAll });

    // If NOT select all (specific columns requested), return only those columns
    if (!isSelectAll) {
      const result = filteredRows.map((row) => {
        const selectedRow = {};
        columns.forEach((col) => {
          // Handle both string and object formats
          const columnName = typeof col === "string" ? col : col.name;
          if (row.hasOwnProperty(columnName)) {
            selectedRow[columnName] = row[columnName];
          }
        });
        return selectedRow;
      });
      console.log("Selected columns result:", result);
      return result;
    }

    // Return all columns
    const result = filteredRows.map((row) => ({ ...row }));
    console.log("All columns result:", result);
    return result;
  }

  // Updates rows from the table
  update({ updates, where }) {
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
        });
      }
    });

    return { updatedCount, message: `${updatedCount} row(s) updated.` };
  }

  // Deletes rows from the table
  delete({ where }) {
    if (!where) {
      // Delete all rows if no WHERE clause
      const deletedCount = this.#rows.length;
      this.#rows = [];
      return { deletedCount, message: `${deletedCount} row(s) deleted.` };
    }

    // Filter out rows that match the WHERE condition
    const initialLength = this.#rows.length;
    this.#rows = this.#rows.filter((row) => !this.#evaluateCondition(row, where));
    const deletedCount = initialLength - this.#rows.length;

    return { deletedCount, message: `${deletedCount} row(s) deleted.` };
  }

  getRows() {
    return this.#rows;
  }

  getColumns() {
    return this.#columns;
  }

  #evaluateCondition(row, condition) {
    if (!condition) return true;

    // Handle logical operators for complex WHERE clauses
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
        // Simple LIKE implementation (case-insensitive)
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
