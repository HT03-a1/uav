import { useState, useEffect } from 'react';
import api from '../../services/api.js';

export default function PendingTeams() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPendingTeams();
  }, []);

  const fetchPendingTeams = async () => {
    try {
      const response = await api.get('/admin/pending-teams');
      setTeams(response.data.teams);
    } catch (err) {
      setError(err.response?.data?.error || 'Lỗi khi tải danh sách');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (pendingId) => {
    if (!window.confirm('Bạn có chắc muốn duyệt tài khoản này?')) {
      return;
    }

    try {
      await api.post(`/admin/approve-team/${pendingId}`);
      alert('Đã duyệt tài khoản thành công!');
      fetchPendingTeams();
    } catch (err) {
      alert(err.response?.data?.error || 'Lỗi khi duyệt tài khoản');
    }
  };

  const handleReject = async (pendingId) => {
    if (!window.confirm('Bạn có chắc muốn từ chối yêu cầu này?')) {
      return;
    }

    try {
      await api.post(`/admin/reject-team/${pendingId}`);
      alert('Đã từ chối yêu cầu đăng ký');
      fetchPendingTeams();
    } catch (err) {
      alert(err.response?.data?.error || 'Lỗi khi từ chối');
    }
  };

  if (loading) {
    return <div className="text-center py-8">Đang tải...</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Tài khoản chờ duyệt</h1>

      {error && (
        <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {teams.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-600">Không có yêu cầu đăng ký nào đang chờ duyệt</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tên tổ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Mã tổ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Người liên hệ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Số điện thoại
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ngày đăng ký
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {teams.map((team) => (
                <tr key={team.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {team.teamName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {team.teamCode}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {team.contactName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {team.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {team.phone}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(team.createdAt).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleApprove(team.id)}
                      className="text-green-600 hover:text-green-900"
                    >
                      Duyệt
                    </button>
                    <button
                      onClick={() => handleReject(team.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Từ chối
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

