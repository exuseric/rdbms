import Parser from "./lib/utils/sql-parser/index.js";

export default class Database {
  #tables;
  #parser;
  constructor(tables = new Map(), parser = new Parser()) {
    this.#tables = tables;
    this.#parser = parser;
  }

  // The main query interface for the database
  query(sql) {
    const parsed = this.#parser.parse(sql);
    console.log(parsed);
  }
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
