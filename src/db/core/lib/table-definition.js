export default class Table {
  // Creates a new Table instance.
  #name;
  #rows;
  #nextRowId;
  #primaryKey;
  #uniqueColumns;

  constructor(name, columns, constraints) {
    this.#name = name;
    this.#rows = [];
    this.#nextRowId = 1;
    this.#primaryKey = null;
    this.#uniqueColumns = new Set();
  }

  // Processes the provided table constraints
  setConstraints() {}

  // Inserts a new row into the table.
  insert() {}

  // Selects rows from the table
  select() {}

  // Updates rows from the table
  update() {}

  // Deletes rows from the table
  delete() {}
}
