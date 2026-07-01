export type NotificationType = 'success' | 'error' | 'info';

export interface Notification {
  type: NotificationType;
  message: string;
  description?: string;
  txid?: string;
}

export const notify = (notification: Notification) => {
  // In production, integrate with a toast library like react-hot-toast
  // For now, use console with structure for future integration
  const prefix = notification.type === 'error' ? '❌' : notification.type === 'success' ? '✅' : 'ℹ️';
  if (process.env.NODE_ENV !== 'production') console.log(`${prefix} ${notification.message}`, notification.description || '');
  if (notification.txid) {
    if (process.env.NODE_ENV !== 'production') console.log(`🔗 https://solscan.io/tx/${notification.txid}?cluster=devnet`);
  }
};
