# Contact Management System

A PostgreSQL script that combines a doubly linked list, a hash index and substring search.

## Requirements

PostgreSQL 12 or later.

## Usage

```bash
createdb contacts_db
psql -d contacts_db -f contacts.sql
```

The script drops and recreates the `contacts` table, then runs a demo.

## Operations

| Operation | Query |
|---|---|
| Add contact | `SELECT add_contact('Alice', '1234567890');` |
| Search by keyword | `SELECT * FROM search_keyword('Al');` |
| Search by exact name | `SELECT * FROM find_by_name('Alice');` |
| View all (forward) | `SELECT * FROM contacts_forward;` |
| View all (backward) | `SELECT * FROM contacts_backward;` |

## Design

- **Doubly linked list:** each row stores `prev_id` and `next_id`. The views walk the list with recursive queries.
- **Hash table:** a hash index on `lower(name)`. On very small tables, PostgreSQL may choose a sequential scan instead.
- **Substring search:** `contains_text` implements the naive algorithm.

## Rules

- Names are case-insensitive and unique.
- A phone number has 6 to 20 characters: digits, spaces or hyphens, with an optional leading `+`.

## Limitations

SQL has no interactive text menu: each menu option is a query. Editing and deleting are not supported; deleting a row would require relinking its neighbours.
