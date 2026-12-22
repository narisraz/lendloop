/** Sends a saved notification to n8n, now or later. */
export interface DeliveryQueue {
  enqueue(notificationId: string, delayMinutes: number): Promise<void>;
}
