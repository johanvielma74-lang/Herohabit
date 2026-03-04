import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("habits.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    frequency TEXT DEFAULT 'daily',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS completions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER,
    date TEXT NOT NULL,
    FOREIGN KEY(habit_id) REFERENCES habits(id)
  );

  CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    target_date TEXT
  );

  CREATE TABLE IF NOT EXISTS challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    target_count INTEGER DEFAULT 5,
    reward_points INTEGER DEFAULT 100,
    week_start TEXT NOT NULL,
    created_by TEXT,
    status TEXT DEFAULT 'active'
  );

  CREATE TABLE IF NOT EXISTS challenge_participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_id INTEGER,
    user_email TEXT NOT NULL,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(challenge_id) REFERENCES challenges(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/habits", (req, res) => {
    const habits = db.prepare("SELECT * FROM habits").all();
    const completions = db.prepare("SELECT * FROM completions").all();
    res.json({ habits, completions });
  });

  app.post("/api/habits", (req, res) => {
    const { name, frequency } = req.body;
    const info = db.prepare("INSERT INTO habits (name, frequency) VALUES (?, ?)").run(name, frequency);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/habits/:id", (req, res) => {
    db.prepare("DELETE FROM completions WHERE habit_id = ?").run(req.params.id);
    db.prepare("DELETE FROM habits WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.post("/api/habits/:id/complete", (req, res) => {
    const { date } = req.body;
    const habitId = req.params.id;
    
    // Toggle completion
    const existing = db.prepare("SELECT id FROM completions WHERE habit_id = ? AND date = ?").get(habitId, date);
    if (existing) {
      db.prepare("DELETE FROM completions WHERE id = ?").run(existing.id);
      res.json({ status: "removed" });
    } else {
      db.prepare("INSERT INTO completions (habit_id, date) VALUES (?, ?)").run(habitId, date);
      res.json({ status: "added" });
    }
  });

  app.get("/api/goals", (req, res) => {
    const goals = db.prepare("SELECT * FROM goals").all();
    res.json(goals);
  });

  app.post("/api/goals", (req, res) => {
    const { title, description } = req.body;
    const info = db.prepare("INSERT INTO goals (title, description) VALUES (?, ?)").run(title, description);
    res.json({ id: info.lastInsertRowid });
  });

  app.get("/api/challenges", (req, res) => {
    const userEmail = req.query.email as string;
    const challenges = db.prepare("SELECT * FROM challenges ORDER BY id DESC").all();
    
    // For each challenge, check if user has joined
    const challengesWithJoinStatus = challenges.map((c: any) => {
      const participant = userEmail ? db.prepare("SELECT id FROM challenge_participants WHERE challenge_id = ? AND user_email = ?").get(c.id, userEmail) : null;
      const participantCount = db.prepare("SELECT COUNT(*) as count FROM challenge_participants WHERE challenge_id = ?").get(c.id) as any;
      return { ...c, joined: !!participant, participantCount: participantCount.count };
    });
    
    res.json(challengesWithJoinStatus);
  });

  app.post("/api/challenges", (req, res) => {
    const { title, description, week_start, target_count, reward_points, created_by } = req.body;
    const info = db.prepare("INSERT INTO challenges (title, description, week_start, target_count, reward_points, created_by) VALUES (?, ?, ?, ?, ?, ?)").run(title, description, week_start, target_count || 5, reward_points || 100, created_by);
    res.json({ id: info.lastInsertRowid });
  });

  app.post("/api/challenges/:id/join", (req, res) => {
    const { email } = req.body;
    const challengeId = req.params.id;
    
    const existing = db.prepare("SELECT id FROM challenge_participants WHERE challenge_id = ? AND user_email = ?").get(challengeId, email);
    if (existing) {
      return res.status(400).json({ error: "Already joined" });
    }
    
    db.prepare("INSERT INTO challenge_participants (challenge_id, user_email) VALUES (?, ?)").run(challengeId, email);
    res.json({ success: true });
  });

  // Vite middleware for development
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

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
