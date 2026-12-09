export interface NotificationPayload {
  recipientEmail: string;
  eventType: string;
  subject: string;
  metadata: Record<string, unknown>;
}

export interface NotificationService {
  notify(payload: NotificationPayload): Promise<void>;
}

export class NoopAuditNotificationService implements NotificationService {
  async notify(payload: NotificationPayload): Promise<void> {
    if (process.env.NODE_ENV !== "test") {
      console.info(
        `[NotificationService:NOOP] to=${payload.recipientEmail} event=${payload.eventType}`
      );
    }
  }
}

export class WebhookNotificationService implements NotificationService {
  constructor(private readonly webhookUrl: string) {}

  async notify(payload: NotificationPayload): Promise<void> {
    const res = await fetch(this.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "PRESTON",
        timestamp: new Date().toISOString(),
        ...payload,
      }),
    });
    if (!res.ok) {
      throw new Error(`Notification webhook returned HTTP ${res.status}`);
    }
  }
}

export function getNotificationService(): NotificationService {
  const webhookUrl = process.env.WEBHOOK_NOTIFICATION_URL;
  if (webhookUrl) {
    return new WebhookNotificationService(webhookUrl);
  }
  return new NoopAuditNotificationService();
}
