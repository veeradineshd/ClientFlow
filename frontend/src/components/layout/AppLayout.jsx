import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { notificationService } from '../../services/notificationService';

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const location = useLocation();

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications({ limit: 8 });
      setUnreadCount(data.unreadCount || 0);
      setRecentNotifications(data.notifications || []);
    } catch {
      // Ignore transient polling errors
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications, location.pathname]);

  useEffect(() => {
    const interval = setInterval(refreshNotifications, 45000);
    return () => clearInterval(interval);
  }, [refreshNotifications]);

  const handleMarkRead = async (id) => {
    try {
      const data = await notificationService.markAsRead(id);
      setUnreadCount(data.unreadCount ?? 0);
      setRecentNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch {
      // Ignore
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreadCount={unreadCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          unreadCount={unreadCount}
          recentNotifications={recentNotifications}
          onMarkRead={handleMarkRead}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet context={{ refreshNotifications }} />
        </main>
      </div>
    </div>
  );
}
