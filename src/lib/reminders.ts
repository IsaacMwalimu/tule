/**
 * The optional daily "Tule nini leo?" reminder.
 *
 * It is a LOCAL notification scheduled on the phone: no server, no push token, nothing sent anywhere.
 * Not available on the web.
 */
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import type { Reminder } from '@/data/types';
import { t } from './i18n';

export const remindersSupported = Platform.OS !== 'web';

const CHANNEL = 'daily-reminder';
const CATEGORY = 'daily-menu';
/** Action button on the reminder: open WhatsApp with today's meals. */
export const SEND_ACTION = 'send-whatsapp';

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Ask for permission if needed. Returns true if notifications are allowed. */
async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } });
  return asked.granted;
}

/**
 * Apply the reminder setting: cancel any old reminder and, if on, schedule a new daily one.
 * Returns false if the user has blocked notifications.
 */
export async function applyReminder(r: Reminder): Promise<boolean> {
  if (!remindersSupported) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!r.on) return true;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: t('Daily meal reminder'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  if (!(await ensurePermission())) return false;
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: SEND_ACTION, buttonTitle: t('Send on WhatsApp'), options: { opensAppToForeground: true } },
  ]);
  await Notifications.scheduleNotificationAsync({
    content: {
      title: t('Tule nini leo?'),
      body: t("Tap to see today's meals, or send them to your family on WhatsApp."),
      categoryIdentifier: CATEGORY,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: r.hour,
      minute: r.minute,
      channelId: CHANNEL,
    },
  });
  return true;
}

/**
 * Handle taps on the reminder, including when the tap launched the app.
 * `send` is true when the user pressed "Send on WhatsApp".
 */
export function useReminderResponses(onResponse: (send: boolean) => void, ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    let handled: string | undefined;
    const handle = (r: Notifications.NotificationResponse | null) => {
      if (!r || r.notification.request.identifier + r.actionIdentifier === handled) return;
      if (r.notification.request.content.categoryIdentifier !== CATEGORY && r.actionIdentifier !== SEND_ACTION) return;
      handled = r.notification.request.identifier + r.actionIdentifier;
      // Forget the tap so restarting the app does not act on it again.
      Notifications.clearLastNotificationResponse();
      onResponse(r.actionIdentifier === SEND_ACTION);
    };
    handle(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
}
