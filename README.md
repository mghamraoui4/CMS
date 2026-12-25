# Contact Management System

A console application that combines a doubly linked list, a hash table and string matching.

## Features

- Add contacts (name and phone number)
- Search contacts by substring
- Look up a contact by exact name
- View contacts in forward and backward order

## Requirements

Node.js 14 or later. No dependencies.

## Usage

```bash
node contacts.js
```

```
1) Add  2) Search  3) Lookup  4) Forward  5) Backward  0) Exit
```

## Design

| Component | Role | Complexity |
|---|---|---|
| `DoublyLinkedList` | Keeps insertion order, traversed with `next` / `prev` | Append O(1), traversal O(n) |
| `HashTable` | Maps a name to its list node (separate chaining, resizes at 75% load) | Lookup O(1) on average |
| `contains` (KMP) | Substring matching | O(n + m) per name |
| `ContactManager` | Validation, add, lookup, search | Add O(1) on average |

## Rules

- Names are case-insensitive and must be unique.
- A phone number has 6 to 20 characters: digits, spaces or hyphens, with an optional leading `+`.

## Use as a module

```js
const { ContactManager } = require("./contacts");

const manager = new ContactManager();
manager.add("Sara", "+212 6 11 22 33 44");
manager.add("Amine", "0612345678");

manager.lookup("sara");        // { name: "Sara", phone: "+212 6 11 22 33 44" }
manager.search("mi");          // [{ name: "Amine", phone: "0612345678" }]
[...manager.list.backward()];  // Amine, then Sara
```

## Limitations

Contacts are stored in memory only and are lost when the program exits. Editing and deleting are not supported.
