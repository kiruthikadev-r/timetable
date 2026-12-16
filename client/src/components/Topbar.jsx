import { useEffect, useState } from 'react';
import { Bell, LogOut, ChevronDown, KeyRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth, handleError } from '../context/AuthContext';
import api from '../api/axios';
import Modal from './Modal';
import { Field, TextInput, PrimaryButton, SecondaryButton } from './FormControls';

const ROLE_LABEL = { superadmin: 'Super Admin', hod: 'HOD', faculty: 'Faculty' };

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  const changePassword = async (e) => {
    e.preventDefault();
    setChangingPassword(true);
    try {
      await api.put('/auth/change-password', passwordForm);
      toast.success('Password changed successfully');
      setPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      handleError(err);
    } finally {
      setChangingPassword(false);
    }
  };

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setUnread(res.data.unreadCount || 0))
      .catch(() => {});
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#EADCF3] bg-[#FBF2FB]/80 px-6 backdrop-blur-md">
      <div className="text-sm text-slate-500">
        Welcome back, <span className="font-medium text-slate-800">{user?.name}</span>
      </div>

      <div className="flex items-center gap-4">
        <Link to="/notifications" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100">
          <Bell size={20} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#9992E0] text-sm font-semibold text-white">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-sm font-medium text-slate-800">{user?.name}</p>
              <p className="text-xs text-slate-400">{ROLE_LABEL[user?.role]}</p>
            </div>
            <ChevronDown size={16} className="text-slate-400" />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 mt-2 w-44 rounded-lg border border-[#EADCF3] bg-[#FBF2FB] py-1 shadow-card"
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setPasswordModal(true);
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
              >
                <KeyRound size={16} /> Change password
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      <Modal open={passwordModal} onClose={() => setPasswordModal(false)} title="Change Password" width="max-w-sm">
        <form onSubmit={changePassword}>
          <Field label="Current Password" required>
            <TextInput
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            />
          </Field>
          <Field label="New Password" required hint="At least 6 characters">
            <TextInput
              type="password"
              required
              minLength={6}
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setPasswordModal(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={changingPassword}>
              {changingPassword ? 'Saving...' : 'Save'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </header>
  );
}
