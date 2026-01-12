/**
 * @typedef {import('./db/core/db.js').default} Database
 */

import readline from "readline";
import db from "./db/core/db.js";
import initializeDatabase from "./utils/initialize-db.js";

/**
 * The Read-Eval-Print Loop (REPL) for interacting with the RDBMS.
 * Allows users to input SQL commands and meta-commands (.help, .exit)
 * and see the results directly in the console.
 */

/** @type {readline.Interface} */
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: "DB> ",
});

/** @type {string} */
let multilineCommand = "";

/** @type {string} */
const helpMessage = `
.help                - Display this help message
.exit                - Exit the REPL
<SQL Statement>      - Execute a SQL statement (terminate with semicolon or on a single line)
`;

/**
 * Displays the help message to the console.
 * @returns {void}
 */
const displayHelp = () => {
  console.log(helpMessage);
};

/**
 * Initializes the database with sample data and starts the REPL prompt.
 * @returns {Promise<void>}
 * @throws {Error} If database initialization fails.
 */
const startRepl = async () => {
  console.log("Initializing database with sample data...");
  try {
    /** @type {{success: boolean, error?: string}} */
    const { success, error } = await initializeDatabase(db); // Pass db instance
    if (success) {
      console.log("Database initialized successfully.");
    } else {
      console.error("Database initialization failed:", error);
      process.exit(1);
    }
  } catch (err) {
    console.error("Database initialization failed unexpectedly:", /** @type {Error} */ (err).message);
    process.exit(1);
  }

  console.log("Welcome to the RDBMS REPL. Type '.help' for commands.");
  rl.prompt();
};

/**
 * Handles a single command line input, executing SQL or meta-commands.
 * @param {string} command - The command string to handle.
 * @returns {Promise<void>}
 */
const handleCommand = async (command) => {
  command = command.trim();

  if (command === ".exit") {
    console.log("Exiting REPL.");
    rl.close();
    return;
  }

  if (command === ".help") {
    displayHelp();
    rl.prompt();
    return;
  }

  try {
    /** @type {any} */
    const result = db.query(command);
    if (Array.isArray(result) && result.length > 0) {
      console.table(result);
    } else if (result) {
      console.log(result);
    } else {
      console.log("Command executed successfully.");
    }
  } catch (error) {
    console.error("ERROR:", /** @type {Error} */ (error).message);
  }
  rl.prompt();
};

rl.on("line", (line) => {
  /** @type {string} */
  const trimmedLine = line.trim();

  // Check for multi-line command termination (e.g., with a semicolon)
  if (multilineCommand) {
    multilineCommand += " " + trimmedLine;
    if (trimmedLine.endsWith(";") || trimmedLine.startsWith(".")) {
      handleCommand(multilineCommand);
      multilineCommand = "";
    } else {
      rl.setPrompt("...> ");
    }
  } else if (trimmedLine.endsWith(";") || trimmedLine.startsWith(".")) {
    handleCommand(trimmedLine);
  } else {
    // Start multi-line command
    multilineCommand = trimmedLine;
    rl.setPrompt("...> ");
  }
  rl.prompt();
});

rl.on("close", () => {
  process.exit(0);
});

startRepl();