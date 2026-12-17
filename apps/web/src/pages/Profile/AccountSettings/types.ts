import type { NotificationFamily } from "@gc-digital-talent/graphql";

export interface UpdateNotificationInput {
  enabledInAppNotifications: NotificationFamily[];
  enabledContactEmailNotifications: NotificationFamily[];
  enabledWorkEmailNotifications: NotificationFamily[];
}

export type NotificationType = "inApp" | "contactEmail" | "workEmail";

export interface FormValues {
  systemMessages: NotificationType[];
  applicationUpdates: NotificationType[];
  jobAlerts: NotificationType[];
}
