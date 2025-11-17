# 🚁 Hệ thống quản lý xưởng sản xuất UAV

Hệ thống fullstack quản lý tài khoản và giao tiếp real-time giữa admin và các tổ sản xuất trong xưởng UAV.

## 📋 Mô tả

Hệ thống bao gồm:
- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Node.js + Express + SQLite + Socket.IO
- **Tính năng chính**:
  - Đăng ký tài khoản tổ (chờ admin duyệt)
  - Admin duyệt/từ chối tài khoản
  - Đăng nhập với JWT
  - Chat real-time giữa admin và các tổ
  - Dashboard quản lý cho admin

## 🛠️ Công nghệ sử dụng

### Backend
- Node.js + Express
- SQLite (better-sqlite3)
- Socket.IO (chat real-time)
- JWT (xác thực)
- bcryptjs (mã hóa mật khẩu)

### Frontend
- React 18
- Vite
- Tailwind CSS
- React Router
- Socket.IO Client
- Axios

## 📦 Cài đặt

### Backend

1. Di chuyển vào thư mục backend:
```bash
cd backend
```

2. Cài đặt dependencies:
```bash
npm install
```

3. Tạo file `.env` (tùy chọn, có thể dùng giá trị mặc định):
```bash
PORT=5000
JWT_SECRET=your-secret-key-change-in-production
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

4. Chạy server:
```bash
npm run dev
```

Server sẽ chạy tại `http://localhost:5000`

### Frontend

1. Di chuyển vào thư mục frontend:
```bash
cd frontend
```

2. Cài đặt dependencies:
```bash
npm install
```

3. Chạy development server:
```bash
npm run dev
```

Frontend sẽ chạy tại `http://localhost:5173`

## 🗄️ Database

Database SQLite sẽ được tạo tự động khi chạy backend lần đầu tại `backend/data/database.sqlite`.

### Schema

**Bảng users:**
- id (INTEGER, PK)
- name (TEXT)
- email (TEXT, UNIQUE)
- team_code (TEXT)
- role (TEXT: "admin" | "team")
- status (TEXT: "approved" | "pending" | "rejected")
- password_hash (TEXT)
- created_at (DATETIME)
- updated_at (DATETIME)

**Bảng messages:**
- id (INTEGER, PK)
- sender_id (INTEGER, FK -> users.id)
- receiver_id (INTEGER, FK -> users.id)
- content (TEXT)
- created_at (DATETIME)

### Seed Data

Khi chạy backend lần đầu, hệ thống sẽ tự động tạo:

**Admin:**
- Email: `admin@uavfactory.local`
- Password: `Admin@123`

**5 Teams (đã được duyệt):**
- `team1@uavfactory.local` - Tổ Hàn (TEAM001)
- `team2@uavfactory.local` - Tổ Lắp Ráp (TEAM002)
- `team3@uavfactory.local` - Tổ Kiểm Định (TEAM003)
- `team4@uavfactory.local` - Tổ Nghiên Cứu (TEAM004)
- `team5@uavfactory.local` - Tổ Bảo Trì (TEAM005)
- Password mặc định: `Team@123`

## 🚀 Sử dụng

### Đăng nhập Admin

1. Truy cập `http://localhost:5173/login`
2. Đăng nhập với:
   - Email: `admin@uavfactory.local`
   - Password: `Admin@123`
3. Sau khi đăng nhập, bạn sẽ được chuyển đến Dashboard Admin

### Đăng nhập Team

1. Truy cập `http://localhost:5173/login`
2. Đăng nhập với một trong các tài khoản team:
   - Email: `team1@uavfactory.local` (hoặc mã tổ: `TEAM001`)
   - Password: `Team@123`
3. Sau khi đăng nhập, bạn sẽ được chuyển đến trang Chat

### Đăng ký tài khoản mới

1. Truy cập `http://localhost:5173/register`
2. Điền đầy đủ thông tin:
   - Tên tổ
   - Mã tổ
   - Người liên hệ
   - Email
   - Số điện thoại
   - Mật khẩu
3. Sau khi đăng ký thành công, tài khoản sẽ ở trạng thái "pending"
4. Admin cần duyệt tài khoản trong Dashboard > "Tài khoản chờ duyệt"

### Admin Dashboard

Sau khi đăng nhập với tài khoản admin, bạn có thể:

1. **Tài khoản chờ duyệt**: Xem và duyệt/từ chối các yêu cầu đăng ký
2. **Danh sách tổ**: Xem tất cả các tổ đã được tạo, tạo tổ mới
3. **Chat**: Chat real-time với các tổ

### Chat

- **Admin**: Có thể chọn bất kỳ tổ nào từ danh sách để chat
- **Team**: Chỉ có thể chat với admin (1-1)

## 📁 Cấu trúc thư mục

```
webUAV/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js          # Database configuration
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── adminController.js
│   │   │   └── messageController.js
│   │   ├── middleware/
│   │   │   └── auth.js        # Authentication middleware
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── admin.js
│   │   │   └── messages.js
│   │   ├── services/
│   │   │   └── socketService.js # Socket.IO setup
│   │   ├── utils/
│   │   │   ├── jwt.js
│   │   │   ├── password.js
│   │   │   └── jsonFile.js
│   │   └── server.js
│   ├── data/
│   │   ├── database.sqlite    # SQLite database (tự động tạo)
│   │   └── pending_teams.json # Pending registration requests
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   └── admin/
│   │   │       ├── PendingTeams.jsx
│   │   │       ├── TeamList.jsx
│   │   │       └── AdminChat.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   └── TeamChat.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
└── README.md
```

## 🔧 API Endpoints

### Auth
- `POST /api/auth/register-team` - Đăng ký tài khoản tổ
- `POST /api/auth/login` - Đăng nhập
- `GET /api/auth/me` - Lấy thông tin user hiện tại

### Admin (cần authenticate + admin role)
- `GET /api/admin/pending-teams` - Lấy danh sách tài khoản chờ duyệt
- `POST /api/admin/approve-team/:pendingId` - Duyệt tài khoản
- `POST /api/admin/reject-team/:pendingId` - Từ chối tài khoản
- `GET /api/admin/teams` - Lấy danh sách tất cả teams
- `POST /api/admin/create-team` - Tạo tài khoản tổ mới
- `POST /api/admin/reset-password/:teamId` - Reset mật khẩu cho team

### Messages (cần authenticate)
- `GET /api/messages/:otherUserId` - Lấy lịch sử chat
- `POST /api/messages` - Gửi tin nhắn

## 🔐 Authentication

Hệ thống sử dụng JWT (JSON Web Token) để xác thực. Token được lưu trong localStorage và được gửi kèm trong header `Authorization: Bearer <token>`.

## 💬 Socket.IO Events

### Client → Server
- `send_message` - Gửi tin nhắn mới
- `typing` - Đang gõ
- `stop_typing` - Dừng gõ

### Server → Client
- `new_message` - Nhận tin nhắn mới
- `message_sent` - Xác nhận tin nhắn đã gửi
- `user_typing` - User đang gõ

## 🐛 Troubleshooting

### Backend không chạy được
- Kiểm tra đã cài đặt Node.js (phiên bản 18+)
- Kiểm tra port 5000 có đang bị chiếm dụng không
- Xóa `backend/data/database.sqlite` và chạy lại để tạo database mới

### Frontend không kết nối được với backend
- Kiểm tra backend đã chạy tại `http://localhost:5000`
- Kiểm tra proxy trong `vite.config.js`
- Kiểm tra CORS settings trong backend

### Socket.IO không hoạt động
- Kiểm tra backend đã chạy
- Kiểm tra URL Socket.IO trong frontend (mặc định: `http://localhost:5000`)
- Kiểm tra token đã được gửi trong auth của Socket.IO

## 📝 Ghi chú

- Mật khẩu mặc định cho các team seed là `Team@123`
- Khi admin duyệt tài khoản từ pending, mật khẩu mặc định sẽ là `Team@123` (có thể reset sau)
- File `pending_teams.json` lưu các yêu cầu đăng ký chờ duyệt
- Database SQLite được tạo tự động khi chạy backend lần đầu

## 📄 License

MIT

