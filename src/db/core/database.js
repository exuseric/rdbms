export default class Database {
  #tables;
  constructor() {
    /**
     * @type {Map<string, Table>}
     */
    this.#tables = new Map();
  }

  // The main query interface for the database
  query() {}
  // Creates a new table in the database.
  create() {}
  // Inserts a new row into a table.
  insert() {}
  // Selects rows from a table.
  select() {}
  // Updates rows in a table.
  update() {}
  // Deletes rows from a table.
  delete() {}
}
