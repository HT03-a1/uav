import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext';

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export default function TeamChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [showReactionPicker, setShowReactionPicker] = useState(null);
  const [socket, setSocket] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchGroupMessages();
  }, []);

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token');
      const newSocket = io('http://localhost:5000', {
        auth: { token }
      });

      newSocket.on('connect', () => {
        console.log('Đã kết nối Socket.IO');
      });

      newSocket.on('new_message', (message) => {
        setMessages((prev) => {
          // Kiểm tra xem tin nhắn đã tồn tại chưa để tránh duplicate
          if (prev.find(m => m.id === message.id)) {
            return prev;
          }
          return [...prev, message];
        });
        scrollToBottom();
      });

      newSocket.on('reaction_updated', ({ messageId, reactions }) => {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === messageId ? { ...msg, reactions } : msg
          )
        );
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchGroupMessages = async () => {
    try {
      const response = await api.get('/messages/group');
      setMessages(response.data.messages);
    } catch (err) {
      console.error('Lỗi tải tin nhắn group:', err);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    socket.emit('send_message', {
      isGroupChat: true,
      content: newMessage,
      parentMessageId: replyingTo?.id || null
    });

    setNewMessage('');
    setReplyingTo(null);
  };

  const handleReply = (message) => {
    setReplyingTo(message);
  };

  const handleReaction = (messageId, reaction) => {
    if (!socket) return;
    socket.emit('add_reaction', { messageId, reaction });
    setShowReactionPicker(null);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Group Chat - Tất cả tổ và Admin</h1>
      
      <div className="bg-white rounded-lg shadow-lg flex flex-col" style={{ height: '600px' }}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <h2 className="font-semibold text-gray-800">💬 Chat chung</h2>
          <div className="text-sm text-gray-500">Tất cả tổ sản xuất và admin</div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              Chưa có tin nhắn nào. Hãy bắt đầu cuộc trò chuyện!
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.sender_id === user.id;
              const senderDisplayName = msg.sender_role === 'admin' 
                ? `👑 ${msg.sender_name}` 
                : msg.sender_team_code 
                  ? `${msg.sender_name} (${msg.sender_team_code})`
                  : msg.sender_name;
              
              return (
                <div
                  key={msg.id}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group`}
                >
                  <div className="relative">
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        isOwn
                          ? 'bg-blue-600 text-white'
                          : msg.sender_role === 'admin'
                          ? 'bg-purple-100 text-purple-900 border border-purple-300'
                          : 'bg-gray-200 text-gray-900'
                      }`}
                    >
                      {/* Reply preview */}
                      {msg.parent_content && (
                        <div className={`mb-2 pb-2 border-l-2 pl-2 ${
                          isOwn ? 'border-blue-300' : 'border-gray-400'
                        }`}>
                          <div className="text-xs opacity-75">
                            {msg.parent_sender_id === user.id ? 'Bạn' : msg.parent_sender_name}
                          </div>
                          <div className="text-xs opacity-60 truncate">
                            {msg.parent_content}
                          </div>
                        </div>
                      )}

                      <div className="text-sm font-medium mb-1">
                        {isOwn ? 'Bạn' : senderDisplayName}
                      </div>
                      <div>{msg.content}</div>
                      <div className={`text-xs mt-1 ${isOwn ? 'opacity-75' : 'opacity-60'}`}>
                        {new Date(msg.created_at).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>

                      {/* Reactions */}
                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {Object.entries(msg.reactions).map(([reaction, users]) => (
                            <button
                              key={reaction}
                              onClick={() => handleReaction(msg.id, reaction)}
                              className={`px-2 py-1 rounded-full text-xs ${
                                isOwn 
                                  ? 'bg-blue-500 text-white' 
                                  : 'bg-white border border-gray-300'
                              } hover:bg-opacity-80`}
                              title={users.map(u => u.user_name).join(', ')}
                            >
                              {reaction} {users.length}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action buttons (show on hover) */}
                    <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      <button
                        onClick={() => handleReply(msg)}
                        className="p-1 bg-white rounded shadow text-xs hover:bg-gray-100"
                        title="Reply"
                      >
                        💬
                      </button>
                      <div className="relative">
                        <button
                          onClick={() => setShowReactionPicker(showReactionPicker === msg.id ? null : msg.id)}
                          className="p-1 bg-white rounded shadow text-xs hover:bg-gray-100"
                          title="React"
                        >
                          😀
                        </button>
                        {showReactionPicker === msg.id && (
                          <div className="absolute bottom-full right-0 mb-1 bg-white rounded-lg shadow-lg p-2 flex gap-1 z-10">
                            {REACTIONS.map((reaction) => (
                              <button
                                key={reaction}
                                onClick={() => handleReaction(msg.id, reaction)}
                                className="text-2xl hover:scale-125 transition-transform"
                              >
                                {reaction}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Reply preview */}
        {replyingTo && (
          <div className="px-4 py-2 bg-gray-100 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <span className="text-gray-600">Đang reply:</span>
                <span className="ml-2 text-gray-800">{replyingTo.content}</span>
              </div>
              <button
                onClick={() => setReplyingTo(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={replyingTo ? `Trả lời: ${replyingTo.content.substring(0, 30)}...` : "Nhập tin nhắn cho tất cả mọi người..."}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Gửi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
