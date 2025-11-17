import { getDatabase } from '../config/db.js';
import { readPendingTeams, updatePendingTeam, removePendingTeam } from '../utils/jsonFile.js';
import { hashPassword } from '../utils/password.js';

const db = getDatabase();

export async function getAdmin(req, res) {
  try {
    const admin = db.prepare('SELECT id, name, email FROM users WHERE role = ? LIMIT 1').get('admin');
    if (!admin) {
      return res.status(404).json({ error: 'Không tìm thấy admin' });
    }
    res.json({ admin });
  } catch (error) {
    console.error('Lỗi lấy thông tin admin:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
}

export async function getPendingTeams(req, res) {
  try {
    const teams = readPendingTeams();
    const pending = teams.filter(t => t.status === 'pending');
    res.json({ teams: pending });
  } catch (error) {
    console.error('Lỗi lấy danh sách pending teams:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
}

export async function approveTeam(req, res) {
  try {
    const { pendingId } = req.params;
    const teams = readPendingTeams();
    const pendingTeam = teams.find(t => t.id === pendingId && t.status === 'pending');

    if (!pendingTeam) {
      return res.status(404).json({ error: 'Không tìm thấy yêu cầu đăng ký' });
    }

    // Kiểm tra email đã tồn tại chưa
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(pendingTeam.email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email đã được sử dụng' });
    }

    // Tạo user trong DB
    const passwordHash = hashPassword('Team@123'); // Mật khẩu mặc định
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, team_code, role, status, password_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      pendingTeam.teamName,
      pendingTeam.email,
      pendingTeam.teamCode,
      'team',
      'approved',
      passwordHash
    );

    // Cập nhật hoặc xóa khỏi pending
    updatePendingTeam(pendingId, { status: 'approved' });

    res.json({ message: 'Đã duyệt tài khoản thành công' });
  } catch (error) {
    console.error('Lỗi duyệt team:', error);
    res.status(500).json({ error: 'Lỗi server khi duyệt tài khoản' });
  }
}

export async function rejectTeam(req, res) {
  try {
    const { pendingId } = req.params;
    const teams = readPendingTeams();
    const pendingTeam = teams.find(t => t.id === pendingId && t.status === 'pending');

    if (!pendingTeam) {
      return res.status(404).json({ error: 'Không tìm thấy yêu cầu đăng ký' });
    }

    // Cập nhật status thành rejected
    updatePendingTeam(pendingId, { status: 'rejected' });

    res.json({ message: 'Đã từ chối yêu cầu đăng ký' });
  } catch (error) {
    console.error('Lỗi từ chối team:', error);
    res.status(500).json({ error: 'Lỗi server khi từ chối tài khoản' });
  }
}

export async function getAllTeams(req, res) {
  try {
    const teams = db.prepare(`
      SELECT id, name, email, team_code, role, status, created_at
      FROM users 
      WHERE role = 'team'
      ORDER BY created_at DESC
    `).all();

    res.json({ teams });
  } catch (error) {
    console.error('Lỗi lấy danh sách teams:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
}

export async function createTeam(req, res) {
  try {
    const { teamName, teamCode, contactName, email, phone, password } = req.body;

    if (!teamName || !teamCode || !contactName || !email || !phone || !password) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' });
    }

    // Kiểm tra email đã tồn tại chưa
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email đã được sử dụng' });
    }

    // Tạo user
    const passwordHash = hashPassword(password);
    const insertUser = db.prepare(`
      INSERT INTO users (name, email, team_code, role, status, password_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const result = insertUser.run(
      teamName,
      email,
      teamCode,
      'team',
      'approved',
      passwordHash
    );

    res.status(201).json({
      message: 'Đã tạo tài khoản tổ thành công',
      team: {
        id: result.lastInsertRowid,
        name: teamName,
        email,
        teamCode
      }
    });
  } catch (error) {
    console.error('Lỗi tạo team:', error);
    res.status(500).json({ error: 'Lỗi server khi tạo tài khoản' });
  }
}

export async function resetTeamPassword(req, res) {
  try {
    const { teamId } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ? AND role = ?').get(teamId, 'team');
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy tài khoản tổ' });
    }

    const passwordHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(passwordHash, teamId);

    res.json({ message: 'Đã reset mật khẩu thành công' });
  } catch (error) {
    console.error('Lỗi reset mật khẩu:', error);
    res.status(500).json({ error: 'Lỗi server khi reset mật khẩu' });
  }
}
