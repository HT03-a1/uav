import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../../data/database.sqlite');
let db = null;

export function initDatabase() {
  db = new Database(dbPath);
  
  // Tạo bảng users
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      team_code TEXT,
      role TEXT NOT NULL CHECK(role IN ('admin', 'team')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tạo bảng messages
  // Lưu ý: receiver_id = 0 được dùng cho group chat (không có FOREIGN KEY constraint cho receiver_id)
  // parent_message_id: ID của tin nhắn được reply (NULL nếu không phải reply)
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      parent_message_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id),
      FOREIGN KEY (parent_message_id) REFERENCES messages(id)
    )
  `);

  // Tạo bảng message_reactions để lưu reactions (icon) của tin nhắn
  db.exec(`
    CREATE TABLE IF NOT EXISTS message_reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      reaction TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(message_id, user_id, reaction)
    )
  `);

  // Migration: Nếu bảng messages đã tồn tại với FOREIGN KEY cho receiver_id, cần recreate
  // Kiểm tra xem có FOREIGN KEY constraint cho receiver_id không
  try {
    const tableInfo = db.prepare(`
      SELECT sql FROM sqlite_master 
      WHERE type='table' AND name='messages'
    `).get();
    
    if (tableInfo && tableInfo.sql && tableInfo.sql.includes('FOREIGN KEY (receiver_id)')) {
      console.log('🔄 Đang migrate bảng messages để hỗ trợ group chat...');
      // Tạo bảng tạm
      db.exec(`
        CREATE TABLE messages_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sender_id INTEGER NOT NULL,
          receiver_id INTEGER NOT NULL,
          content TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (sender_id) REFERENCES users(id)
        )
      `);
      
      // Copy dữ liệu
      db.exec(`INSERT INTO messages_new SELECT * FROM messages`);
      
      // Drop bảng cũ và rename bảng mới
      db.exec(`DROP TABLE messages`);
      db.exec(`ALTER TABLE messages_new RENAME TO messages`);
      
      // Tạo lại index
      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
        CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
        CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
        CREATE INDEX IF NOT EXISTS idx_messages_parent ON messages(parent_message_id);
      `);
      
      console.log('✅ Đã migrate bảng messages thành công');
    } else {
      // Kiểm tra và thêm cột parent_message_id nếu chưa có
      try {
        db.prepare('SELECT parent_message_id FROM messages LIMIT 1').get();
      } catch (e) {
        console.log('🔄 Đang thêm cột parent_message_id vào bảng messages...');
        db.exec(`ALTER TABLE messages ADD COLUMN parent_message_id INTEGER`);
        db.exec(`CREATE INDEX IF NOT EXISTS idx_messages_parent ON messages(parent_message_id)`);
      }
      
      // Tạo index nếu chưa có
      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
        CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
        CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
        CREATE INDEX IF NOT EXISTS idx_messages_parent ON messages(parent_message_id);
      `);
    }
  } catch (error) {
    console.error('Lỗi khi migrate:', error);
    // Tạo index nếu có lỗi
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
      CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
      CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);
      CREATE INDEX IF NOT EXISTS idx_messages_parent ON messages(parent_message_id);
    `);
  }

  // Tạo index cho message_reactions
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_reactions_message ON message_reactions(message_id);
    CREATE INDEX IF NOT EXISTS idx_reactions_user ON message_reactions(user_id);
  `);

  console.log('✅ Database đã được khởi tạo');
  return db;
}

export function getDatabase() {
  if (!db) {
    db = initDatabase();
  }
  return db;
}

export function seedDatabase() {
  const db = getDatabase();
  
  // Kiểm tra xem đã có admin chưa
  const adminExists = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  
  if (!adminExists) {
    console.log('🌱 Đang seed dữ liệu...');
    
    // Tạo admin
    const adminPassword = bcrypt.hashSync('Admin@123', 10);
    db.prepare(`
      INSERT INTO users (name, email, role, status, password_hash)
      VALUES (?, ?, ?, ?, ?)
    `).run('Quản trị xưởng UAV', 'admin@uavfactory.local', 'admin', 'approved', adminPassword);

    // Tạo 5 teams
    const teams = [
      { name: 'Tổ Hàn', email: 'team1@uavfactory.local', code: 'TEAM001' },
      { name: 'Tổ Lắp Ráp', email: 'team2@uavfactory.local', code: 'TEAM002' },
      { name: 'Tổ Kiểm Định', email: 'team3@uavfactory.local', code: 'TEAM003' },
      { name: 'Tổ Nghiên Cứu', email: 'team4@uavfactory.local', code: 'TEAM004' },
      { name: 'Tổ Bảo Trì', email: 'team5@uavfactory.local', code: 'TEAM005' }
    ];

    const teamPassword = bcrypt.hashSync('Team@123', 10);
    const insertTeam = db.prepare(`
      INSERT INTO users (name, email, team_code, role, status, password_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    teams.forEach(team => {
      insertTeam.run(team.name, team.email, team.code, 'team', 'approved', teamPassword);
    });

    console.log('✅ Đã seed dữ liệu: 1 admin + 5 teams');
  }
}

