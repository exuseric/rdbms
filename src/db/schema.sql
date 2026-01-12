-- Create tables
CREATE TABLE categories (id INT PRIMARY KEY, name TEXT UNIQUE NOT NULL, color TEXT NOT NULL);
CREATE TABLE tasks (
  id INT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  done BOOLEAN NOT NULL,
  category_id INT NOT NULL,
  created_at TEXT NOT NULL
);

-- Insert data
INSERT INTO categories VALUES (1, 'Work', '#3b82f6');
INSERT INTO categories VALUES (2, 'Personal', '#10b981');
INSERT INTO categories VALUES (3, 'Shopping', '#f59e0b');

INSERT INTO tasks VALUES (1, 'Finish RDBMS project', 'Implement remaining features and fix bugs.', false, 1, '2026-01-10T10:00:00Z');
INSERT INTO tasks VALUES (2, 'Write blog post about it', 'Summarize the RDBMS project and its challenges.', false, 1, '2026-01-11T11:30:00Z');
INSERT INTO tasks VALUES (3, 'Go grocery shopping', 'Buy vegetables, fruits, and dairy products for the week.', true, 2, '2026-01-09T15:00:00Z');
INSERT INTO tasks VALUES (4, 'Call mom', 'Weekly catch-up call with family.', false, 2, '2026-01-12T09:00:00Z');
INSERT INTO tasks VALUES (5, 'Buy birthday gift', 'Get a gift for friend birthday party.', false, 3, '2026-01-08T14:00:00Z');

-- Select data
SELECT id, title FROM tasks WHERE done = false AND category_id = 1;
SELECT * FROM categories WHERE name = 'Personal' OR name = 'Shopping';

-- Join tables
SELECT T.title, C.name AS category_name FROM tasks AS T JOIN categories AS C ON T.category_id = C.id WHERE T.done = false;
SELECT tasks.title, categories.name, categories.color FROM tasks JOIN categories ON tasks.category_id = categories.id;

-- Update data
UPDATE tasks SET done = true, description = 'Project completed successfully!' WHERE id = 1;
SELECT * FROM tasks WHERE id = 1;

UPDATE categories SET color = '#ff0000' WHERE name = 'Work';
SELECT * FROM categories WHERE name = 'Work';

-- Delete data
DELETE FROM tasks WHERE id = 3;
SELECT * FROM tasks;

DELETE FROM categories WHERE name = 'Shopping';
SELECT * FROM categories;
