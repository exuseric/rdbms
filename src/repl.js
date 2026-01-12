import readline from "readline";
import db from "./db/core/db.js";
import initializeDatabase from "./utils/initialize-db.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: "DB> ",
});

let multilineCommand = "";

const helpMessage = `
.help                - Display this help message
.exit                - Exit the REPL
<SQL Statement>      - Execute a SQL statement
`;

const displayHelp = () => {
  console.log(helpMessage);
};

const startRepl = async () => {
  console.log("Initializing database with sample data...");
  try {
    const { success, error } = await initializeDatabase(db); // Pass db instance
    if (success) {
      console.log("Database initialized successfully.");
    } else {
      console.error("Database initialization failed:", error);
      process.exit(1);
    }
  } catch (err) {
    console.error("Database initialization failed unexpectedly:", err.message);
    process.exit(1);
  }

  console.log("Welcome to the RDBMS REPL. Type '.help' for commands.");
  rl.prompt();
};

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
    const result = db.query(command);
    if (Array.isArray(result) && result.length > 0) {
      console.table(result);
    } else if (result) {
      console.log(result);
    } else {
      console.log("Command executed successfully.");
    }
  } catch (error) {
    console.error("ERROR:", error.message);
  }
  rl.prompt();
};

rl.on("line", (line) => {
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
