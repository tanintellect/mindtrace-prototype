/**
 * Web Notification Utilities for MindTrace PWA Prototype.
 * Handles permission requests and triggering local browser notifications.
 */

/**
 * Request permission for browser system notifications.
 * @returns {Promise<boolean>} True if granted.
 */
export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('This browser does not support desktop notifications');
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  
  return false;
}

/**
 * Check current notification permission status.
 * @returns {string} 'granted' | 'denied' | 'default'
 */
export function getNotificationStatus() {
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Triggers a local system notification if permissions are granted.
 * Falls back to console log and custom alert banner callbacks.
 * 
 * @param {string} title - Notification title.
 * @param {Object} options - Notification options (body, icon).
 */
export function triggerLocalNotification(title, options = {}) {
  const defaultOptions = {
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    ...options
  };

  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, defaultOptions);
    } catch (err) {
      // Fallback for some browsers (like mobile chrome) where service worker is required
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then(registration => {
          registration.showNotification(title, defaultOptions);
        });
      }
    }
  } else {
    console.log(`[Local Reminder Mock]: ${title} - ${options.body}`);
  }
}
