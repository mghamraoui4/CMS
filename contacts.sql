-- Contact Management System (PostgreSQL)
-- Doubly linked list (prev_id / next_id) + hash index + naive substring search

DROP TABLE IF EXISTS contacts CASCADE;

-- Each row is a node of the doubly linked list
CREATE TABLE contacts (
    id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name    VARCHAR(100) NOT NULL CHECK (name <> ''),
    phone   VARCHAR(20)  NOT NULL CHECK (phone ~ '^\+?[0-9 -]{6,20}$'),
    prev_id INT REFERENCES contacts (id),
    next_id INT REFERENCES contacts (id)
);

-- Names are unique, ignoring case
CREATE UNIQUE INDEX contacts_name_unique ON contacts (lower(name));
-- Hash table for exact lookup by name
CREATE INDEX contacts_name_hash ON contacts USING hash (lower(name));

-- 1. Add a contact at the tail of the list
CREATE OR REPLACE FUNCTION add_contact(p_name TEXT, p_phone TEXT)
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
    v_tail INT;
    v_new  INT;
BEGIN
    LOCK TABLE contacts IN EXCLUSIVE MODE;  -- one writer at a time keeps the links consistent
    SELECT id INTO v_tail FROM contacts WHERE next_id IS NULL;

    INSERT INTO contacts (name, phone, prev_id)
    VALUES (trim(p_name), trim(p_phone), v_tail)
    RETURNING id INTO v_new;

    UPDATE contacts SET next_id = v_new WHERE id = v_tail;
    RETURN 'Contact added.';
END $$;

-- Naive substring search: try every starting position
CREATE OR REPLACE FUNCTION contains_text(p_text TEXT, p_pattern TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
    FOR i IN 1 .. length(p_text) - length(p_pattern) + 1 LOOP
        IF substr(p_text, i, length(p_pattern)) = p_pattern THEN
            RETURN TRUE;
        END IF;
    END LOOP;
    RETURN FALSE;
END $$;

-- 2. Search by keyword (substring)
CREATE OR REPLACE FUNCTION search_keyword(p_keyword TEXT)
RETURNS TABLE (name VARCHAR, phone VARCHAR) LANGUAGE sql STABLE AS $$
    SELECT c.name, c.phone FROM contacts c
    WHERE contains_text(lower(c.name), lower(trim(p_keyword)))
    ORDER BY c.id;
$$;

-- 3. Search by exact name (hash index)
CREATE OR REPLACE FUNCTION find_by_name(p_name TEXT)
RETURNS TABLE (name VARCHAR, phone VARCHAR) LANGUAGE sql STABLE AS $$
    SELECT c.name, c.phone FROM contacts c
    WHERE lower(c.name) = lower(trim(p_name));
$$;

-- 4. View all, forward: start at the head and follow next_id
CREATE OR REPLACE VIEW contacts_forward AS
WITH RECURSIVE walk AS (
    SELECT c.*, 1 AS position FROM contacts c WHERE c.prev_id IS NULL
    UNION ALL
    SELECT c.*, w.position + 1 FROM contacts c JOIN walk w ON c.id = w.next_id
)
SELECT position, name, phone FROM walk ORDER BY position;

-- 5. View all, backward: start at the tail and follow prev_id
CREATE OR REPLACE VIEW contacts_backward AS
WITH RECURSIVE walk AS (
    SELECT c.*, 1 AS position FROM contacts c WHERE c.next_id IS NULL
    UNION ALL
    SELECT c.*, w.position + 1 FROM contacts c JOIN walk w ON c.id = w.prev_id
)
SELECT position, name, phone FROM walk ORDER BY position;

-- ---------- Demo ----------
SELECT add_contact('Alice', '1234567890');
SELECT add_contact('Bob', '0612345678');
SELECT add_contact('Alina', '+212 6 11 22 33 44');

SELECT * FROM search_keyword('Al');
SELECT * FROM find_by_name('alice');
SELECT * FROM contacts_forward;
SELECT * FROM contacts_backward;
