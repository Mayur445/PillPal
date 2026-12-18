import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Reminder } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Expo weekday: 1 = Sunday, 2 = Monday, ..., 7 = Saturday
const DAY_MAP: Record<string, number> = {
  sun: 1, mon: 2, tue: 3, wed: 4, thu: 5, fri: 6, sat: 7,
};

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Device.isDevice) return false;

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'PillPal Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }
  return true;
}

/**
 * Schedules one WEEKLY notification per selected day.
 * Returns all notification IDs joined by comma (store this to cancel later).
 */
export async function scheduleReminderNotification(
  reminder: Reminder,
  medicationName: string,
  foodTiming: string
): Promise<string> {
  const [hours, minutes] = reminder.time.split(':').map(Number);

  const days = reminder.repeatDays
    ? reminder.repeatDays.split(',').map(d => d.trim()).filter(d => DAY_MAP[d])
    : Object.keys(DAY_MAP); // fallback: every day

  const foodNote =
    foodTiming === 'before' ? ' (before food)' :
    foodTiming === 'after'  ? ' (after food)'  :
    foodTiming === 'with'   ? ' (with food)'   : '';

  const ids: string[] = [];

  for (const day of days) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Time for your medication',
        body: `Take ${medicationName}${foodNote}`,
        data: { reminderId: reminder.id, medicationName },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: DAY_MAP[day],
        hour: hours,
        minute: minutes,
      },
    });
    ids.push(id);
  }

  return ids.join(',');
}

export async function cancelReminderNotification(notificationId: string): Promise<void> {
  // Supports both single IDs and comma-joined IDs from scheduleReminderNotification
  const ids = notificationId.split(',').map(id => id.trim()).filter(Boolean);
  for (const id of ids) {
    await Notifications.cancelScheduledNotificationAsync(id);
  }
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function cancelNotificationsForReminders(reminderIds: number[]): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    const rid = (n.content.data as any)?.reminderId;
    if (reminderIds.includes(rid)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
}