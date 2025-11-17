import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          Hệ thống quản lý xưởng sản xuất UAV
        </h1>
        <p className="text-xl text-gray-600 mb-12">
          Quản lý tài khoản, giao tiếp và điều phối các tổ sản xuất trong xưởng UAV
        </p>

        {!user ? (
          <div className="flex gap-4 justify-center">
            <Link
              to="/login"
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-lg font-semibold"
            >
              Đăng nhập
            </Link>
            <Link
              to="/register"
              className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 text-lg font-semibold"
            >
              Đăng ký tài khoản tổ
            </Link>
          </div>
        ) : (
          <div className="mt-8">
            {user.role === 'admin' ? (
              <Link
                to="/admin"
                className="inline-block px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-lg font-semibold"
              >
                Vào Dashboard Admin
              </Link>
            ) : (
              <Link
                to="/chat"
                className="inline-block px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-lg font-semibold"
              >
                Vào Chat
              </Link>
            )}
          </div>
        )}

        <div className="mt-16 grid md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-4xl mb-4">👥</div>
            <h3 className="text-xl font-semibold mb-2">Quản lý tài khoản</h3>
            <p className="text-gray-600">
              Admin có thể duyệt và quản lý các tài khoản tổ sản xuất
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-4xl mb-4">💬</div>
            <h3 className="text-xl font-semibold mb-2">Chat real-time</h3>
            <p className="text-gray-600">
              Giao tiếp tức thời giữa admin và các tổ sản xuất
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-2">Dashboard</h3>
            <p className="text-gray-600">
              Theo dõi và quản lý toàn bộ hoạt động của xưởng
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

