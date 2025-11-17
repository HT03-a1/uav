import { getDatabase } from '../config/db.js';

const db = getDatabase();

// ID đặc biệt cho group chat (0 = group chat chung)
const GROUP_CHAT_ID = 0;

export async function getGroupMessages(req, res) {
  try {
    // Lấy tất cả tin nhắn trong group chat (receiver_id = 0) kèm thông tin reply và reactions
    const messages = db.prepare(`
      SELECT m.*, 
        s.name as sender_name, s.email as sender_email, s.role as sender_role,
        s.team_code as sender_team_code,
        pm.content as parent_content,
        pm.sender_id as parent_sender_id,
        ps.name as parent_sender_name
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      LEFT JOIN messages pm ON m.parent_message_id = pm.id
      LEFT JOIN users ps ON pm.sender_id = ps.id
      WHERE m.receiver_id = ?
      ORDER BY m.created_at ASC
    `).all(GROUP_CHAT_ID);

    // Lấy reactions cho mỗi tin nhắn
    const messagesWithReactions = messages.map(msg => {
      const reactions = db.prepare(`
        SELECT mr.*, u.name as user_name
        FROM message_reactions mr
        JOIN users u ON mr.user_id = u.id
        WHERE mr.message_id = ?
      `).all(msg.id);

      // Nhóm reactions theo loại
      const reactionsByType = {};
      reactions.forEach(r => {
        if (!reactionsByType[r.reaction]) {
          reactionsByType[r.reaction] = [];
        }
        reactionsByType[r.reaction].push(r);
      });

      return {
        ...msg,
        reactions: reactionsByType
      };
    });

    res.json({ messages: messagesWithReactions });
  } catch (error) {
    console.error('Lỗi lấy tin nhắn group:', error);
    res.status(500).json({ error: 'Lỗi server khi lấy tin nhắn' });
  }
}

export async function getMessages(req, res) {
  try {
    const { otherUserId } = req.params;
    const currentUserId = req.user.id;

    // Nếu otherUserId = 0, trả về group messages
    if (parseInt(otherUserId) === 0) {
      return getGroupMessages(req, res);
    }

    const messages = db.prepare(`
      SELECT m.*, 
        s.name as sender_name, s.email as sender_email,
        r.name as receiver_name, r.email as receiver_email
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      JOIN users r ON m.receiver_id = r.id
      WHERE (m.sender_id = ? AND m.receiver_id = ?)
         OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
    `).all(currentUserId, otherUserId, otherUserId, currentUserId);

    res.json({ messages });
  } catch (error) {
    console.error('Lỗi lấy tin nhắn:', error);
    res.status(500).json({ error: 'Lỗi server khi lấy tin nhắn' });
  }
}

export async function sendMessage(req, res) {
  try {
    const { receiverId, content, isGroupChat, parentMessageId } = req.body;
    const senderId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung tin nhắn' });
    }

    // Nếu là group chat, dùng GROUP_CHAT_ID
    const finalReceiverId = isGroupChat ? GROUP_CHAT_ID : receiverId;

    if (!isGroupChat && finalReceiverId) {
      // Kiểm tra receiver tồn tại (chỉ khi không phải group chat)
      const receiver = db.prepare('SELECT id FROM users WHERE id = ?').get(finalReceiverId);
      if (!receiver) {
        return res.status(404).json({ error: 'Không tìm thấy người nhận' });
      }
    }

    // Kiểm tra parent message tồn tại nếu có
    if (parentMessageId) {
      const parentMsg = db.prepare('SELECT id FROM messages WHERE id = ?').get(parentMessageId);
      if (!parentMsg) {
        return res.status(404).json({ error: 'Tin nhắn được reply không tồn tại' });
      }
    }

    // Lưu tin nhắn vào DB (receiver_id = 0 được phép cho group chat)
    const result = db.prepare(`
      INSERT INTO messages (sender_id, receiver_id, content, parent_message_id)
      VALUES (?, ?, ?, ?)
    `).run(senderId, finalReceiverId, content.trim(), parentMessageId || null);

    // Lấy tin nhắn vừa tạo kèm thông tin reply
    const message = db.prepare(`
      SELECT m.*, 
        s.name as sender_name, s.email as sender_email, s.role as sender_role,
        s.team_code as sender_team_code,
        pm.content as parent_content,
        pm.sender_id as parent_sender_id,
        ps.name as parent_sender_name
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      LEFT JOIN messages pm ON m.parent_message_id = pm.id
      LEFT JOIN users ps ON pm.sender_id = ps.id
      WHERE m.id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json({
      message: 'Đã gửi tin nhắn',
      data: message
    });
  } catch (error) {
    console.error('Lỗi gửi tin nhắn:', error);
    res.status(500).json({ error: 'Lỗi server khi gửi tin nhắn' });
  }
}

export async function addReaction(req, res) {
  try {
    const { messageId, reaction } = req.body;
    const userId = req.user.id;

    if (!messageId || !reaction) {
      return res.status(400).json({ error: 'Thiếu thông tin messageId hoặc reaction' });
    }

    // Kiểm tra message tồn tại
    const message = db.prepare('SELECT id FROM messages WHERE id = ?').get(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Tin nhắn không tồn tại' });
    }

    // Kiểm tra xem user đã reaction chưa
    const existing = db.prepare(`
      SELECT id FROM message_reactions 
      WHERE message_id = ? AND user_id = ? AND reaction = ?
    `).get(messageId, userId, reaction);

    if (existing) {
      // Nếu đã có, xóa reaction (toggle)
      db.prepare(`
        DELETE FROM message_reactions 
        WHERE message_id = ? AND user_id = ? AND reaction = ?
      `).run(messageId, userId, reaction);
    } else {
      // Nếu chưa có, thêm reaction
      db.prepare(`
        INSERT INTO message_reactions (message_id, user_id, reaction)
        VALUES (?, ?, ?)
      `).run(messageId, userId, reaction);
    }

    // Lấy lại tất cả reactions của message
    const reactions = db.prepare(`
      SELECT mr.*, u.name as user_name
      FROM message_reactions mr
      JOIN users u ON mr.user_id = u.id
      WHERE mr.message_id = ?
    `).all(messageId);

    const reactionsByType = {};
    reactions.forEach(r => {
      if (!reactionsByType[r.reaction]) {
        reactionsByType[r.reaction] = [];
      }
      reactionsByType[r.reaction].push(r);
    });

    res.json({
      message: 'Đã cập nhật reaction',
      reactions: reactionsByType
    });
  } catch (error) {
    console.error('Lỗi thêm reaction:', error);
    res.status(500).json({ error: 'Lỗi server khi thêm reaction' });
  }
}

