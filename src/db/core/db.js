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
 * @typedef {object} ASTNode
 * @property {string} type - The type of the AST node (e.g., "SELECT", "INSERT", "WHERE", "AND", "OR", "CREATE", "UPDATE", "DELETE").
 * @property {string} [table] - The name of the table involved in the operation.
 * @property {Array<ColumnDefinition>} [columns] - Array of column definitions for CREATE statements, or selected columns for SELECT statements.
 * @property {Array<TableConstraint>} [constraints] - Array of table-level constraints for CREATE statements.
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

import Database from "./database.controller.js";

/**
 * Singleton instance of the Database.
 * This ensures that all parts of the application interact with the same database state.
 * @type {Database}
 */
const db = new Database();
export default db;