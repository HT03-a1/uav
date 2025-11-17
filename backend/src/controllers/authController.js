import { getDatabase } from '../config/db.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { addPendingTeam, readPendingTeams } from '../utils/jsonFile.js';
import { v4 as uuidv4 } from 'uuid';

const db = getDatabase();

export async function registerTeam(req, res) {
  try {
    const { teamName, teamCode, contactName, email, phone, password } = req.body;

    // Validation
    if (!teamName || !teamCode || !contactName || !email || !phone || !password) {
      return res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }

    // Kiểm tra email đã tồn tại trong DB chưa
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email đã được sử dụng' });
    }

    // Kiểm tra email đã tồn tại trong pending chưa
    const pendingTeams = readPendingTeams();
    const existingPending = pendingTeams.find(t => t.email === email);
    if (existingPending) {
      return res.status(400).json({ error: 'Email đã có yêu cầu đăng ký đang chờ duyệt' });
    }

    // Thêm vào pending_teams.json
    const pendingTeam = {
      id: uuidv4(),
      teamName,
      teamCode,
      contactName,
      email,
      phone,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    addPendingTeam(pendingTeam);

    res.status(201).json({
      message: 'Đăng ký thành công, vui lòng chờ admin duyệt',
      data: { id: pendingTeam.id }
    });
  } catch (error) {
    console.error('Lỗi đăng ký:', error);
    res.status(500).json({ error: 'Lỗi server khi đăng ký' });
  }
}

export async function login(req, res) {
  try {
    const { emailOrCode, password } = req.body;

    if (!emailOrCode || !password) {
      return res.status(400).json({ error: 'Vui lòng nhập email/mã tổ và mật khẩu' });
    }

    // Tìm user theo email hoặc team_code
    const user = db.prepare(`
      SELECT * FROM users 
      WHERE email = ? OR team_code = ?
    `).get(emailOrCode, emailOrCode);

    if (!user) {
      return res.status(401).json({ error: 'Email/mã tổ hoặc mật khẩu không đúng' });
    }

    // Kiểm tra mật khẩu
    if (!comparePassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Email/mã tổ hoặc mật khẩu không đúng' });
    }

    // Kiểm tra status
    if (user.role === 'team') {
      if (user.status === 'pending') {
        return res.status(403).json({ error: 'Tài khoản đang chờ duyệt' });
      }
      if (user.status === 'rejected') {
        return res.status(403).json({ error: 'Tài khoản đã bị từ chối' });
      }
    }

    // Tạo token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    });

    // Set cookie (optional)
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.json({
      message: 'Đăng nhập thành công',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        teamCode: user.team_code
      }
    });
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    res.status(500).json({ error: 'Lỗi server khi đăng nhập' });
  }
}

export async function getMe(req, res) {
  try {
    const userId = req.user.id;
    const user = db.prepare('SELECT id, name, email, team_code, role, status FROM users WHERE id = ?').get(userId);

    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy user' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Lỗi lấy thông tin user:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
}

