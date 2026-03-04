export const notificationService = {
  async requestPermission() {
    if (!("Notification" in window)) {
      console.log("Este navegador no soporta notificaciones de escritorio");
      return false;
    }

    if (Notification.permission === "granted") {
      return true;
    }

    if (Notification.permission !== "denied") {
      const permission = await Notification.requestPermission();
      return permission === "granted";
    }

    return false;
  },

  async sendNotification(title: string, options?: NotificationOptions) {
    if (Notification.permission === "granted") {
      return new Notification(title, {
        icon: "/vite.svg", // Fallback icon
        badge: "/vite.svg",
        ...options,
      });
    }
    return null;
  },

  scheduleReminder(habitName: string) {
    // In a real app, this would be handled by a Service Worker or a backend.
    // For this demo, we'll simulate a reminder if the app is open.
    console.log(`Recordatorio programado para: ${habitName}`);
  }
};
