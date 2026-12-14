/** Web version: browsers get no daily reminder, and expo-notifications is not loaded. */
import type { Reminder } from '@/data/types';

export const remindersSupported = false;

export async function applyReminder(_r: Reminder): Promise<boolean> {
  return false;
}

export const SEND_ACTION = 'send-whatsapp';

export function useReminderResponses(_onResponse: (send: boolean) => void, _ready: boolean): void {}
