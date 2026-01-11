export default class Table {
  // Creates a new Table instance.
  #name;
  #rows;
  #columns;
  #nextRowId;
  #primaryKey;
  #uniqueColumns;

  constructor({ name, columns, constraints }) {
    this.#name = name;
    this.#rows = [];
    this.#columns = columns;
    this.#nextRowId = 1;
    this.#primaryKey = null;
    this.#uniqueColumns = new Set();
  }

  // Processes the provided table constraints
  setConstraints() {}

  // Inserts a new row into the table.
  insert({ columns, values }) {
    // If columns not specified, use all columns in order
    const columnNames = columns || this.#columns.map((col) => col.name);

    const row = {};
    columnNames.forEach((col, index) => {
      row[col] = values[index];
    });
    this.#rows.push(row);
    return row;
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
