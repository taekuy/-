import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("database.db");
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    role TEXT DEFAULT 'member'
  );

  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    author TEXT,
    status TEXT DEFAULT 'available',
    exhibition TEXT,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    book_id INTEGER,
    type TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(book_id) REFERENCES books(id)
  );
`);

// Seed initial data if empty
const userCount = db.prepare("SELECT count(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const hashedPassword = bcrypt.hashSync("admin123", 10);
  db.prepare("INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)").run(
    "president",
    hashedPassword,
    "President Admin",
    "president"
  );
  
  // Seed books matching user provided images
  const books = [
    { title: "วารสารรถไฟสัมพันธ์ (รถไฟทางคู่)", author: "การรถไฟแห่งประเทศไทย", exhibition: "ความรู้และวารสาร", image_url: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&q=80&w=400&h=600" },
    { title: "ดาบพิฆาตอสูร (Demon Slayer)", author: "Koyoharu Gotouge", exhibition: "มังงะยอดฮิต", image_url: "https://cms.dmpcdn.com/moviearticle/2020/10/01/1f187160-0398-11eb-b891-19d3c9c459c0_original.jpg" },
    { title: "สตรีมเมอร์ยอดมนุษย์", author: "Webtoon Thailand", exhibition: "เว็บตูนแนะนำ", image_url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=400&h=600" },
    { title: "เพื่อนกันมันส์เกิน", author: "Webtoon Thailand", exhibition: "เว็บตูนแนะนำ", image_url: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=400&h=600" },
    { title: "หน้ากากตั๊กแตน (The Mask)", author: "Unknown Artist", exhibition: "ศิลปะร่วมสมัย", image_url: "https://images.unsplash.com/photo-1501446529957-6226bd447c46?auto=format&fit=crop&q=80&w=400&h=600" },
  ];
  
  // Force sync books to ensure images are correct
  const existingBooks = db.prepare("SELECT count(*) as count FROM books").get() as { count: number };
  if (existingBooks.count === 0 || true) { // Force re-seed for this update
    db.prepare("DELETE FROM books").run();
    const insertBook = db.prepare("INSERT INTO books (title, author, exhibition, image_url) VALUES (?, ?, ?, ?)");
    books.forEach(b => insertBook.run(b.title, b.author, b.exhibition, b.image_url));
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: "Invalid token" });
    }
  };

  // --- API Routes ---

  // 2.2.4 Registration
  app.post("/api/register", (req, res) => {
    const { username, password, name } = req.body;
    try {
      const hashedPassword = bcrypt.hashSync(password, 10);
      const result = db.prepare("INSERT INTO users (username, password, name) VALUES (?, ?, ?)").run(username, hashedPassword, name);
      res.json({ id: result.lastInsertRowid });
    } catch (err) {
      res.status(400).json({ error: "Username already exists" });
    }
  });

  // 2.2.5 & 2.2.11 Login
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role, name: user.name }, JWT_SECRET);
    res.json({ token, user: { id: user.id, username: user.username, role: user.role, name: user.name } });
  });

  // 2.2.6 Get all books
  app.get("/api/books", authenticate, (req, res) => {
    const books = db.prepare("SELECT * FROM books").all();
    res.json(books);
  });

  // 2.2.8 Borrow Book (Renamed from Scan)
  app.post("/api/borrow", authenticate, (req, res) => {
    const { bookId } = req.body;
    const userId = (req as any).user.id;
    
    const book = db.prepare("SELECT * FROM books WHERE id = ?").get(bookId) as any;
    if (!book) return res.status(404).json({ error: "Book not found" });
    if (book.status === 'borrowed') return res.status(400).json({ error: "Book already borrowed" });

    const update = db.transaction(() => {
      db.prepare("UPDATE books SET status = 'borrowed' WHERE id = ?").run(bookId);
      db.prepare("INSERT INTO transactions (user_id, book_id, type) VALUES (?, ?, ?)").run(userId, bookId, "borrow");
    });
    update();
    res.json({ success: true });
  });

  // 2.2.9 Return Book
  app.post("/api/return", authenticate, (req, res) => {
    const { bookId } = req.body;
    const userId = (req as any).user.id;

    const book = db.prepare("SELECT * FROM books WHERE id = ?").get(bookId) as any;
    if (!book) return res.status(404).json({ error: "Book not found" });
    if (book.status === "available") return res.status(400).json({ error: "Book is already available" });

    const update = db.transaction(() => {
      db.prepare("UPDATE books SET status = 'available' WHERE id = ?").run(bookId);
      db.prepare("INSERT INTO transactions (user_id, book_id, type) VALUES (?, ?, ?)").run(userId, bookId, "return");
    });
    update();
    res.json({ success: true });
  });

  // Admin: Add Book
  app.post("/api/admin/books", authenticate, (req, res) => {
    if ((req as any).user.role !== 'president') return res.status(403).json({ error: "Forbidden" });
    const { title, author, exhibition, image_url } = req.body;
    try {
      const result = db.prepare("INSERT INTO books (title, author, exhibition, image_url) VALUES (?, ?, ?, ?)")
        .run(title, author, exhibition, image_url || `https://picsum.photos/seed/${Math.random()}/400/600`);
      res.json({ id: result.lastInsertRowid });
    } catch (err) {
      res.status(500).json({ error: "Failed to add book" });
    }
  });

  // 2.2.10 History
  app.get("/api/history", authenticate, (req, res) => {
    const userId = (req as any).user.id;
    const history = db.prepare(`
      SELECT t.*, b.title, b.author 
      FROM transactions t 
      JOIN books b ON t.book_id = b.id 
      WHERE t.user_id = ? 
      ORDER BY t.timestamp DESC
    `).all(userId);
    res.json(history);
  });

  // 2.2.12 Admin: Get Members
  app.get("/api/admin/members", authenticate, (req, res) => {
    if ((req as any).user.role !== 'president') return res.status(403).json({ error: "Forbidden" });
    const members = db.prepare("SELECT id, username, name, role FROM users WHERE role = 'member'").all();
    res.json(members);
  });

  // Admin: Get All Transactions
  app.get("/api/admin/transactions", authenticate, (req, res) => {
    if ((req as any).user.role !== 'president') return res.status(403).json({ error: "Forbidden" });
    const transactions = db.prepare(`
      SELECT t.*, b.title, u.name as user_name 
      FROM transactions t 
      JOIN books b ON t.book_id = b.id 
      JOIN users u ON t.user_id = u.id
      ORDER BY t.timestamp DESC
    `).all();
    res.json(transactions);
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
