/**
 * @typedef {object} ASTNode
 * @property {string} type - The type of the AST node (e.g., "SELECT", "INSERT", "WHERE", "AND", "OR", "CREATE", "UPDATE", "DELETE").
 * @property {string} [table] - The name of the table involved in the operation.
 * @property {Array<import("../../database.controller.js").ColumnDefinition>} [columns] - Array of column definitions for CREATE statements, or selected columns for SELECT statements.
 * @property {Array<import("../../database.controller.js").TableConstraint>} [constraints] - Array of table-level constraints for CREATE statements.
 * @property {string[]} [values] - Array of values for INSERT statements.
 * @property {object} [updates] - Key-value pairs of columns to update for UPDATE statements.
 * @property {object[]} [joins] - Array of join objects for SELECT statements.
 * @property {ASTNode} [where] - The WHERE clause AST node.
 * @property {string} [column] - The column name for conditions.
 * @property {string} [operator] - The operator for conditions.
 * @property {any} [value] - The value for conditions.
 * @property {ASTNode} [left] - The left-hand side of a logical operation.
 * @property {ASTNode} [right] - The right-hand side of a logical operation.
 */

import Database from "../../../db.js";

/**
 * Executes database operations based on a given Abstract Syntax Tree (AST).
 * This class acts as a dispatcher, translating parsed SQL commands into calls
 * to the core database functionalities.
 */
export default class Executor {
  /** @type {Database} */
  #db;

  /**
   * Creates an instance of the Executor.
   * @param {Database} database - The database instance to execute commands against.
   */
  constructor(database) {
    this.#db = database;
  }

  /**
   * Executes a database operation based on the provided Abstract Syntax Tree (AST).
   * It dispatches the operation to the appropriate method of the Database instance.
   * @param {ASTNode} ast - The Abstract Syntax Tree representing the SQL command.
   * @returns {any} The result of the executed database operation.
   * @throws {Error} If the AST is null or represents an unsupported command type.
   */
  execute(ast) {
    if (!ast) {
      throw new Error("Cannot execute a null AST.");
    }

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