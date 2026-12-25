// Contact Management System: doubly linked list + hash table + KMP string matching
const normalize = (s) => s.trim().toLowerCase();

// ---------- Doubly linked list: keeps insertion order ----------
class Node {
  constructor(contact) {
    this.contact = contact;
    this.prev = null;
    this.next = null;
  }
}

class DoublyLinkedList {
  head = null;
  tail = null;

  append(contact) {
    const node = new Node(contact);
    if (!this.tail) {
      this.head = this.tail = node;
    } else {
      node.prev = this.tail;
      this.tail.next = node;
      this.tail = node;
    }
    return node;
  }

  *forward() {
    for (let n = this.head; n; n = n.next) yield n.contact;
  }

  *backward() {
    for (let n = this.tail; n; n = n.prev) yield n.contact;
  }
}

// ---------- Hash table (separate chaining): O(1) average lookup ----------
class HashTable {
  buckets = Array.from({ length: 8 }, () => []);
  size = 0;

  hash(key) {
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return h % this.buckets.length;
  }

  get(key) {
    return this.buckets[this.hash(key)].find(([k]) => k === key)?.[1];
  }

  // Assumes the key is not already stored
  set(key, value) {
    if (this.size >= this.buckets.length * 0.75) this.resize();
    this.buckets[this.hash(key)].push([key, value]);
    this.size++;
  }

  resize() {
    const entries = this.buckets.flat();
    this.buckets = Array.from({ length: this.buckets.length * 2 }, () => []);
    for (const [k, v] of entries) this.buckets[this.hash(k)].push([k, v]);
  }
}

// ---------- KMP substring search: O(n + m) ----------
function contains(text, pattern) {
  if (!pattern) return true;

  // lps[i] = length of the longest proper prefix that is also a suffix
  const lps = new Array(pattern.length).fill(0);
  for (let i = 1, len = 0; i < pattern.length; i++) {
    while (len && pattern[i] !== pattern[len]) len = lps[len - 1];
    if (pattern[i] === pattern[len]) len++;
    lps[i] = len;
  }

  for (let i = 0, j = 0; i < text.length; i++) {
    while (j && text[i] !== pattern[j]) j = lps[j - 1];
    if (text[i] === pattern[j]) j++;
    if (j === pattern.length) return true;
  }
  return false;
}

// ---------- Contact manager ----------
class ContactManager {
  list = new DoublyLinkedList();
  index = new HashTable();

  add(name, phone) {
    name = name.trim();
    phone = phone.trim();
    if (!name) throw new Error("Name is required.");
    if (!/^\+?[\d\s-]{6,20}$/.test(phone)) throw new Error("Invalid phone number.");
    const key = normalize(name);
    if (this.index.get(key)) throw new Error(`"${name}" already exists.`);
    const contact = { name, phone };
    this.index.set(key, this.list.append(contact));
    return contact;
  }

  lookup(name) {
    return this.index.get(normalize(name))?.contact ?? null;
  }

  search(substring) {
    const pattern = normalize(substring);
    return [...this.list.forward()].filter((c) => contains(normalize(c.name), pattern));
  }
}

// ---------- Command-line menu ----------
async function main() {
  const readline = require("node:readline");
  const rl = readline.createInterface({ input: process.stdin });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (question) => {
    process.stdout.write(question);
    return (await lines.next()).value; // undefined when input ends
  };

  const manager = new ContactManager();
  const show = (contacts) => {
    const all = [...contacts];
    if (!all.length) return console.log("No contacts found.");
    for (const c of all) console.log(`- ${c.name}: ${c.phone}`);
  };

  while (true) {
    console.log("\n1) Add  2) Search  3) Lookup  4) Forward  5) Backward  0) Exit");
    const choice = (await ask("Choice: "))?.trim();
    if (choice === undefined || choice === "0") break;

    try {
      if (choice === "1") {
        const name = (await ask("Name: ")) ?? "";
        const phone = (await ask("Phone: ")) ?? "";
        manager.add(name, phone);
        console.log("Contact added.");
      } else if (choice === "2") {
        show(manager.search((await ask("Substring: ")) ?? ""));
      } else if (choice === "3") {
        const found = manager.lookup((await ask("Exact name: ")) ?? "");
        show(found ? [found] : []);
      } else if (choice === "4") {
        show(manager.list.forward());
      } else if (choice === "5") {
        show(manager.list.backward());
      } else {
        console.log("Unknown choice.");
      }
    } catch (err) {
      console.log(`Error: ${err.message}`);
    }
  }
  rl.close();
}

if (require.main === module) main();

module.exports = { ContactManager, contains };
