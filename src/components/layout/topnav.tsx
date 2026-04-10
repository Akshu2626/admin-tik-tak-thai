'use client';

import { useTheme } from 'next-themes';
import { useNotificationStore } from '@/stores/notification-store';
import { Button } from '@/components/ui/button';
import { Bell, Moon, Sun, Menu } from 'lucide-react';
// import { NotificationDropdown } from './notification-dropdown';
import { useState, useRef, useEffect } from 'react';
import { NotificationDropdown } from './notification-dropdown';
import { useUIStore } from '@/stores/ui-store';

export function TopNav() {
  const { theme, setTheme } = useTheme();
  const { unreadCount, fetchUnreadCount } = useNotificationStore();
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);
  const toggleMobileSidebar = useUIStore((s) => s.toggleMobileSidebar);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initial fetch
    fetchUnreadCount();

    // Refresh every 60 seconds
    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleNotifications = () => {
    const newVal = !showNotifications;
    setShowNotifications(newVal);
    if (newVal) {
      fetchNotifications();
    }
  };

  return (
    <header className="topnav">
      <div className="topnav-left">
        <button
          className="mobile-menu-btn"
          onClick={toggleMobileSidebar}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h2 className="topnav-title">KIML Wallet HR</h2>
      </div>
      <div className="topnav-right">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="topnav-icon-btn"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </Button>

        {/* Notification bell */}
        <div className="relative" ref={dropdownRef}>
          <Button
            variant="ghost"
            size="icon"
            className="topnav-icon-btn"
            onClick={handleToggleNotifications}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notif-badge">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>
          {showNotifications && (
            <NotificationDropdown onClose={() => setShowNotifications(false)} />
          )}
        </div>
      </div>
    </header>
  );
}
