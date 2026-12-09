import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/AdminDashboard.css';

const AdminDashboard = () => {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all'); // all, admin, user
  const [loading, setLoading] = useState(true);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [stats, setStats] = useState({ total: 0, admins: 0, regularUsers: 0 });

  const API_URL = 'http://localhost:5000/api/auth';

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/admin/users`, {
        headers: { 'x-auth-token': token },
      });
      
      if (res.data.success) {
        setUsers(res.data.users);
        setStats({
          total: res.data.total,
          admins: res.data.admins,
          regularUsers: res.data.regularUsers
        });
      }
    } catch (err) {
      showMessage('خطا در دریافت کاربران', 'error');
    } finally {
      setLoading(false);
    }
  };

  const promoteToAdmin = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_URL}/admin/promote-to-admin`,
        { userId },
        { headers: { 'x-auth-token': token } }
      );
      
      if (res.data.success) {
        showMessage('کاربر به ادمین تبدیل شد!', 'success');
        fetchUsers();
      }
    } catch (err) {
      showMessage(err.response?.data?.message || 'خطا در ادمین کردن', 'error');
    }
  };

  const openPasswordModal = (user) => {
    setSelectedUser(user);
    setNewPassword('');
    setShowPasswordModal(true);
  };

  const setPassword = async () => {
    if (!newPassword || newPassword.length < 3) {
      showMessage('پسورد باید حداقل ۳ کاراکتر باشد', 'error');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_URL}/admin/set-password`,
        { userId: selectedUser._id, password: newPassword },
        { headers: { 'x-auth-token': token } }
      );
      
      if (res.data.success) {
        showMessage('پسورد با موفقیت تنظیم شد', 'success');
        setShowPasswordModal(false);
        setSelectedUser(null);
      }
    } catch (err) {
      showMessage(err.response?.data?.message || 'خطا در تنظیم پسورد', 'error');
    }
  };

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 3000);
  };

  const filteredUsers = users.filter(user => {
    if (filter === 'all') return true;
    return user.role === filter;
  });

  return (
    <div className="admin-dashboard">
      {/* هدر */}
      <div className="admin-header">
        <h2>👑 مدیریت کاربران</h2>
        <div className="stats">
          <div className="stat-card">
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">کل کاربران</span>
          </div>
          <div className="stat-card admin-stat">
            <span className="stat-number">{stats.admins}</span>
            <span className="stat-label">ادمین‌ها</span>
          </div>
          <div className="stat-card user-stat">
            <span className="stat-number">{stats.regularUsers}</span>
            <span className="stat-label">کاربران عادی</span>
          </div>
        </div>
      </div>

      {/* پیام */}
      {message.text && (
        <div className={`message ${message.type}`}>
          {message.type === 'success' ? '✅' : '❌'} {message.text}
        </div>
      )}

      {/* فیلتر */}
      <div className="filter-bar">
        <button 
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          همه ({stats.total})
        </button>
        <button 
          className={filter === 'admin' ? 'active' : ''}
          onClick={() => setFilter('admin')}
        >
          ادمین‌ها ({stats.admins})
        </button>
        <button 
          className={filter === 'user' ? 'active' : ''}
          onClick={() => setFilter('user')}
        >
          کاربران عادی ({stats.regularUsers})
        </button>
      </div>

      {/* جدول کاربران */}
      {loading ? (
        <div className="loading">⏳ در حال بارگذاری...</div>
      ) : (
        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>#</th>
                <th>نام کاربری</th>
                <th>ایمیل</th>
                <th>تیم</th>
                <th>نقش</th>
                <th>سکه</th>
                <th>تاریخ عضویت</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user, index) => (
                <tr key={user._id} className={user.role === 'admin' ? 'admin-row' : ''}>
                  <td>{index + 1}</td>
                  <td className="username">{user.username}</td>
                  <td className="email">{user.email}</td>
                  <td>{user.teamName || '-'}</td>
                  <td>
                    <span className={`role-badge ${user.role}`}>
                      {user.role === 'admin' ? '👑 ادمین' : '👤 کاربر'}
                    </span>
                  </td>
                  <td>{user.coins?.toLocaleString() || 0}</td>
                  <td>
                    {user.createdAt 
                      ? new Date(user.createdAt).toLocaleDateString('fa-IR') 
                      : '-'}
                  </td>
                  <td className="actions">
                    {user.role !== 'admin' ? (
                      <button 
                        className="btn-promote"
                        onClick={() => promoteToAdmin(user._id)}
                        title="تبدیل به ادمین"
                      >
                        👑 ادمین
                      </button>
                    ) : (
                      <span className="already-admin">✓ ادمین</span>
                    )}
                    <button 
                      className="btn-password"
                      onClick={() => openPasswordModal(user)}
                      title="تنظیم پسورد"
                    >
                      🔑 پسورد
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredUsers.length === 0 && (
            <div className="no-users">کاربری یافت نشد</div>
          )}
        </div>
      )}

      {/* مودال تنظیم پسورد */}
      {showPasswordModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>🔑 تنظیم پسورد برای {selectedUser?.username}</h3>
            <input
              type="password"
              placeholder="پسورد جدید (حداقل ۳ کاراکتر)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={3}
            />
            <div className="modal-buttons">
              <button className="btn-confirm" onClick={setPassword}>
                ✅ تنظیم پسورد
              </button>
              <button className="btn-cancel" onClick={() => setShowPasswordModal(false)}>
                ❌ انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
