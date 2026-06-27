-- Schema for a simple to-do list
CREATE TABLE IF NOT EXISTS todos (
    id SERIAL PRIMARY KEY,
    userId TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL
);

-- Initial data for the to-do list
INSERT INTO users (name) VALUES
('Bob'),
('Charlie');

INSERT INTO todos (userId, title, description) VALUES
(1, 'Buy groceries', 'Milk, Bread, Eggs, and Butter'),
(1, 'Read a book', 'Finish reading "The Great Gatsby"'),
(2, 'Workout', 'Go for a 30-minute run');
