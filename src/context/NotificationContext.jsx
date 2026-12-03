import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import apiClient from '../utils/apiClient';

const POLL_INTERVAL_MS = 20000;

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [latestToast, setLatestToast] = useState(null);

    // IDs we've already seen; null until the first successful load so existing
    // notifications don't all pop up as toasts on page load.
    const seenIdsRef = useRef(null);
    const toastTimerRef = useRef(null);

    const fetchNotifications = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                seenIdsRef.current = null;
                return;
            }

            const res = await apiClient.get('/notifications');
            const notificationsArray = res.data.data || [];
            setNotifications(notificationsArray);
            setUnreadCount(notificationsArray.filter(n => !n.isRead).length);

            const firstLoad = seenIdsRef.current === null;
            const seen = seenIdsRef.current || new Set();
            const fresh = notificationsArray.filter(n => !seen.has(n._id) && !n.isRead);
            seenIdsRef.current = new Set(notificationsArray.map(n => n._id));

            // Toast only notifications that genuinely arrived since the last poll
            if (!firstLoad && fresh.length > 0) {
                setLatestToast(fresh[0]);
                clearTimeout(toastTimerRef.current);
                toastTimerRef.current = setTimeout(() => setLatestToast(null), 5000);
            }
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
        // Poll while the tab is visible; refresh immediately when the user comes back
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') fetchNotifications();
        }, POLL_INTERVAL_MS);
        const onVisible = () => { if (document.visibilityState === 'visible') fetchNotifications(); };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearInterval(interval);
            clearTimeout(toastTimerRef.current);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [fetchNotifications]);

    const markAsRead = async (id) => {
        try {
            await apiClient.put(`/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error('Failed to mark notification as read:', err);
        }
    };

    const markAllRead = async () => {
        try {
            await apiClient.put('/notifications/read-all');
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error('Failed to mark all as read:', err);
        }
    };

    const clearNotifications = async () => {
        try {
            await apiClient.delete('/notifications/clear-all');
            setNotifications([]);
            setUnreadCount(0);
        } catch (err) {
            console.error('Failed to clear notifications:', err);
        }
    };

    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            latestToast,
            setLatestToast,
            markAsRead,
            markAllRead,
            clearNotifications,
            refresh: fetchNotifications
        }}>
            {children}
        </NotificationContext.Provider>
    );
};
