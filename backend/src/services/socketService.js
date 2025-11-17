import { verifyToken } from '../utils/jwt.js';
import { getDatabase } from '../config/db.js';

const db = getDatabase();
const userSockets = new Map(); // userId -> socketId

export function setupSocketIO(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Không có token'));
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new Error('Token không hợp lệ'));
    }

    socket.userId = decoded.id;
    socket.userRole = decoded.role;
    next();
  });

  io.on('connection', (socket) => {
    console.log(`✅ User ${socket.userId} đã kết nối`);

    // Lưu socket của user
    userSockets.set(socket.userId, socket.id);

    // Join room theo userId để dễ dàng gửi tin nhắn
    socket.join(`user_${socket.userId}`);
    
    // Join group chat room (tất cả users đều join vào room này)
    socket.join('group_chat');

    // Lắng nghe tin nhắn mới
    socket.on('send_message', async (data) => {
      try {
        const { receiverId, content, isGroupChat, parentMessageId } = data;
        const senderId = socket.userId;
        const GROUP_CHAT_ID = 0;

        if (!content || !content.trim()) {
          socket.emit('error', { message: 'Dữ liệu không hợp lệ' });
          return;
        }

        // Nếu là group chat, dùng GROUP_CHAT_ID
        const finalReceiverId = isGroupChat ? GROUP_CHAT_ID : receiverId;

        // Lưu vào DB (receiver_id = 0 được phép cho group chat)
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

        // Thêm reactions rỗng cho message mới
        message.reactions = {};

        if (isGroupChat) {
          // Gửi tin nhắn đến tất cả users trong group chat
          io.to('group_chat').emit('new_message', message);
        } else {
          // Gửi tin nhắn đến người nhận
          io.to(`user_${receiverId}`).emit('new_message', message);
        }

        // Xác nhận cho người gửi
        socket.emit('message_sent', message);
      } catch (error) {
        console.error('Lỗi xử lý tin nhắn:', error);
        socket.emit('error', { message: 'Lỗi khi gửi tin nhắn' });
      }
    });

    // Lắng nghe reaction
    socket.on('add_reaction', async (data) => {
      try {
        const { messageId, reaction } = data;
        const userId = socket.userId;

        if (!messageId || !reaction) {
          socket.emit('error', { message: 'Thiếu thông tin messageId hoặc reaction' });
          return;
        }

        // Kiểm tra message tồn tại
        const message = db.prepare('SELECT id, receiver_id FROM messages WHERE id = ?').get(messageId);
        if (!message) {
          socket.emit('error', { message: 'Tin nhắn không tồn tại' });
          return;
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

        // Broadcast reaction update
        if (message.receiver_id === 0) {
          // Group chat
          io.to('group_chat').emit('reaction_updated', {
            messageId,
            reactions: reactionsByType
          });
        } else {
          // Private chat
          io.to(`user_${message.receiver_id}`).emit('reaction_updated', {
            messageId,
            reactions: reactionsByType
          });
        }
      } catch (error) {
        console.error('Lỗi xử lý reaction:', error);
        socket.emit('error', { message: 'Lỗi khi thêm reaction' });
      }
    });

    // Lắng nghe khi user đang typing
    socket.on('typing', (data) => {
      const { receiverId } = data;
      socket.to(`user_${receiverId}`).emit('user_typing', {
        userId: socket.userId,
        isTyping: true
      });
    });

    socket.on('stop_typing', (data) => {
      const { receiverId } = data;
      socket.to(`user_${receiverId}`).emit('user_typing', {
        userId: socket.userId,
        isTyping: false
      });
    });

    // Xử lý disconnect
    socket.on('disconnect', () => {
      console.log(`❌ User ${socket.userId} đã ngắt kết nối`);
      userSockets.delete(socket.userId);
    });
  });
}

