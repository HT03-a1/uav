import { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import PendingTeams from '../components/admin/PendingTeams';
import TeamList from '../components/admin/TeamList';
import AdminChat from '../components/admin/AdminChat';

export default function AdminDashboard() {
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white shadow-md min-h-screen">
          <div className="p-4">
            <h2 className="text-xl font-bold text-gray-800 mb-6">Admin Dashboard</h2>
            <nav className="space-y-2">
              <Link
                to="/admin/pending"
                className={`block px-4 py-2 rounded-lg ${
                  currentPath.includes('/pending')
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                📋 Tài khoản chờ duyệt
              </Link>
              <Link
                to="/admin/teams"
                className={`block px-4 py-2 rounded-lg ${
                  currentPath.includes('/teams')
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                👥 Danh sách tổ
              </Link>
              <Link
                to="/admin/chat"
                className={`block px-4 py-2 rounded-lg ${
                  currentPath.includes('/chat')
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                💬 Chat
              </Link>
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8">
          <Routes>
            <Route path="/pending" element={<PendingTeams />} />
            <Route path="/teams" element={<TeamList />} />
            <Route path="/chat" element={<AdminChat />} />
            <Route path="/" element={<PendingTeams />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

