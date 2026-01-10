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
  insert(columns, values) {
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
  select() {}

  // Updates rows from the table
  update() {}

  // Deletes rows from the table
  delete() {}

  getRows() {
    return this.#rows;
  }

  getColumns() {
    return this.#columns;
  }
}
