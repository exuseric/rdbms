# Custom RDBMS Task Manager

## Overview

This project implements a simplified Relational Database Management System (RDBMS) from scratch in JavaScript, coupled with a command-line Read-Eval-Print Loop (REPL) and a basic web-based Task Manager application. The goal is to demonstrate fundamental database concepts, SQL parsing, query execution, and integration with a web interface.

## Features

### Custom RDBMS
*   **SQL Parser:** Converts SQL statements into an Abstract Syntax Tree (AST).
*   **Query Executor:** Processes the AST to perform database operations.
*   **Table Management:** Handles table creation, column definitions, and row storage.
*   **CRUD Operations:** Supports `CREATE TABLE`, `INSERT INTO`, `SELECT FROM`, `UPDATE SET`, `DELETE FROM`.
*   **WHERE Clause:** Advanced filtering with `AND`, `OR`, and parentheses for grouping conditions.
*   **INNER JOINs:** Combines data from multiple tables.
*   **Constraints:** Enforces `PRIMARY KEY`, `UNIQUE`, and `NOT NULL` constraints.

### Interactive REPL
*   A command-line interface for executing SQL queries directly against the custom RDBMS.
*   Supports meta-commands like `.help` and `.exit`.
*   Initializes with sample data on startup.

### Web Application
*   **Express.js Backend:** Provides a RESTful API for managing categories and tasks.
*   **Vanilla JavaScript Frontend:** A single-page application (SPA) for task and category management, including:
    *   Creating, reading, updating, and deleting tasks and categories.
    *   Toggling task completion status.
    *   Filtering tasks by completion status.
    *   Displaying task statistics.
    *   Interactive tabbed interface for categories.

## Getting Started

To set up and run the project:

1.  **Clone the repository:**
    ```bash
    git clone [repository_url]
    cd rdbms/db
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Run the Web Application (Backend & Frontend):**
    ```bash
    npm start
    ```
    The web application will be available at `http://localhost:3030`.
    The database will automatically initialize with sample data on startup.

4.  **Run the REPL (Command-Line Interface):**
    ```bash
    npm run repl
    ```
    This will open an interactive console where you can type SQL queries. The database will also initialize with sample data.

## Project Structure

```
.
├───.git/
├───node_modules/
├───src/
│   ├───db/
│   │   ├───core/                    # Core RDBMS implementation (Database, Table, Parser, Executor)
│   │   │   ├───db.js                # Singleton Database instance
│   │   │   ├───database.controller.js # Main Database class
│   │   │   └───lib/
│   │   │       ├───table.definition.js # Table class
│   │   │       └───utils/
│   │   │           ├───constants.js # SQL keywords
│   │   │           ├───query-executor/ # Query Executor
│   │   │           └───sql-parser/  # Lexer and Parser
│   │   │               └───README.md # Parser documentation
│   │   ├───schema.sql             # Example SQL schema and data
│   │   └───core/README.md         # Core RDBMS Markdown documentation
│   ├───public/                    # Frontend static files (HTML, CSS, JS)
│   │   ├───index.html
│   │   ├───UI_IMPLEMENTATION_STORY.md # Frontend implementation story
│   │   └───lib/
│   │       ├───app.css
│   │       ├───app.js             # Frontend main logic
│   │       └───utils/             # Frontend utilities (API calls, use cases)
│   └───utils/
│       └───initialize-db.js       # Database initialization script
├───IMPLEMENTATION_GUIDE.md        # Detailed implementation guide
├───package.json                   # Project metadata and scripts
├───REMAINING_TASKS.md             # List of remaining development tasks
└───README.md                      # (This file) Project overview
```

## Core RDBMS Concepts

The custom RDBMS processes SQL queries through a pipeline:
1.  **Lexical Analysis:** The `Lexer` breaks down SQL into `Tokens`.
2.  **Syntactic Analysis:** The `Parser` transforms tokens into an Abstract Syntax Tree (AST).
3.  **Execution:** The `Executor` dispatches AST nodes to the `Database` methods.
4.  **Data Management:** The `Database` class orchestrates operations across various `Table` instances, which manage the actual data and enforce constraints.

For a more in-depth understanding, refer to `IMPLEMENTATION_GUIDE.md` and the JSDoc comments within the `src/db/core/` directory.

## Web Application

The web application provides a user-friendly interface to interact with the RDBMS. The backend (`src/index.js`) exposes a RESTful API, and the frontend (`src/public/lib/app.js`) consumes these APIs using vanilla JavaScript to provide a dynamic user experience for managing tasks and categories.

## License

ISC License.
