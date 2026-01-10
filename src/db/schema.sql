-- Create tables
CREATE TABLE categories (id INT PRIMARY KEY, name TEXT UNIQUE);
CREATE TABLE tasks (id INT PRIMARY KEY, title TEXT, category_id INT, done BOOLEAN);

-- Insert data
INSERT INTO categories VALUES (1, 'Work');
INSERT INTO categories VALUES (2, 'Personal');

INSERT INTO tasks VALUES (1, 'Finish RDBMS project', 1, false);
INSERT INTO tasks VALUES (2, 'Write blog post about it', 1, false);
INSERT INTO tasks VALUES (3, 'Go grocery shopping', 2, true);

-- Select data
SELECT * FROM tasks;
SELECT * FROM categories;

-- Select with WHERE clause
SELECT * FROM tasks WHERE done = false;
SELECT * FROM tasks WHERE category_id = 1;

-- Join tables
SELECT tasks.title, categories.name FROM tasks JOIN categories ON tasks.category_id = categories.id;

-- Update data
UPDATE tasks SET done = true WHERE id = 1;
SELECT * FROM tasks WHERE id = 1;

-- Delete data
DELETE FROM tasks WHERE id = 3;
SELECT * FROM tasks;
