import Database from "../../../db.js";

/**
 * Executes database operations based on a given Abstract Syntax Tree (AST).
 * This class acts as a dispatcher, translating parsed SQL commands into calls
 * to the core database functionalities.
 */
export default class Executor {
  /**
   * @type {Database}
   */
  #db;

  constructor(database) {
    this.#db = database;
  }

  execute(ast) {
    console.log("Executing AST");
    console.log(JSON.stringify(ast, null, 2));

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

      case "SELECT":
        return this.#db.select({
          name: ast.table,
          columns: ast.columns,
          joins: ast.joins || [],
          where: ast.where || null,
        });

      case "UPDATE":
        return this.#db.update({
          name: ast.table,
          updates: ast.updates || {},
          where: ast.where || null,
        });

      case "DELETE":
        return this.#db.delete({
          name: ast.table,
          where: ast.where || null,
        });

      default:
        throw new Error(`Unsupported AST type: ${ast.type}`);
    }
  }
}
