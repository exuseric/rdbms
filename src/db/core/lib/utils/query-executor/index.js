/**
 * Executes database operations based on a given Abstract Syntax Tree (AST).
 * This class acts as a dispatcher, translating parsed SQL commands into calls
 * to the core database functionalities.
 */
export default class Executor {
  #db;
  constructor(database) {
    this.#db = database;
  }

  execute(ast) {
    console.log(`Executing AST`);
    if (!ast) return;
    switch (ast.type) {
      case "CREATE":
        return this.#db.create({
          name: ast.table,
          columns: ast.columns,
          constraints: ast.constraints,
        });
      case "INSERT":
        return this.#db.insert({
          name: ast.table,
          columns: ast.columns,
          values: ast.values,
        });
      default:
        throw new Error(`Unsupported AST type: ${ast.type}`);
    }
  }
}
