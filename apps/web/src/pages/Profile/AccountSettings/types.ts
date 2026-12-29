export type NotificationType = "inApp" | "contactEmail" | "workEmail";

export interface FormValues {
  systemMessages: NotificationType[];
  applicationUpdates: NotificationType[];
  jobAlerts: NotificationType[];
}
