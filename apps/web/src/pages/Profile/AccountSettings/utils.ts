import {
  NotificationFamily,
  type UpdateEnabledNotificationsMutationVariables,
} from "@gc-digital-talent/graphql";

import type { FormValues, NotificationType } from "./types";

export const formValuesToData = (
  { systemMessages, applicationUpdates, jobAlerts }: FormValues,
  includeWorkEmail: boolean,
): UpdateEnabledNotificationsMutationVariables => {
  const inApp: NotificationFamily[] = [];
  const contactEmail: NotificationFamily[] = [];
  const workEmail: NotificationFamily[] = [];

  if (systemMessages.includes("workEmail"))
    workEmail.push(NotificationFamily.SystemMessage);

  if (applicationUpdates.includes("inApp"))
    inApp.push(NotificationFamily.ApplicationUpdate);
  if (applicationUpdates.includes("contactEmail"))
    contactEmail.push(NotificationFamily.ApplicationUpdate);
  if (applicationUpdates.includes("workEmail"))
    workEmail.push(NotificationFamily.ApplicationUpdate);

  if (jobAlerts.includes("inApp")) inApp.push(NotificationFamily.JobAlert);
  if (jobAlerts.includes("contactEmail"))
    contactEmail.push(NotificationFamily.JobAlert);
  if (jobAlerts.includes("workEmail"))
    workEmail.push(NotificationFamily.JobAlert);

  return {
    enabledInAppNotifications: inApp,
    enabledEmailNotifications: contactEmail,
    ...(includeWorkEmail && { enabledWorkEmailNotifications: workEmail }),
  };
};

interface EnabledNotifications {
  enabledInAppNotifications: NotificationFamily[];
  enabledContactEmailNotifications: NotificationFamily[];
  enabledWorkEmailNotifications: NotificationFamily[];
}

const getEnabledNotificationFamilyValue = (
  {
    enabledInAppNotifications,
    enabledContactEmailNotifications,
    enabledWorkEmailNotifications,
  }: EnabledNotifications,
  family: NotificationFamily,
): NotificationType[] => {
  let values: NotificationType[] = [];
  if (enabledInAppNotifications.includes(family)) {
    values = [...values, "inApp"];
  }
  if (enabledContactEmailNotifications.includes(family)) {
    values = [...values, "contactEmail"];
  }
  if (enabledWorkEmailNotifications.includes(family)) {
    values = [...values, "workEmail"];
  }
  return values;
};

export const dataValuesToFormValues = (
  enabledNotifications: EnabledNotifications,
): FormValues => {
  return {
    // In-app and contact email are always on for system messages; only work email is optional
    systemMessages: getEnabledNotificationFamilyValue(
      enabledNotifications,
      NotificationFamily.SystemMessage,
    ),
    applicationUpdates: getEnabledNotificationFamilyValue(
      enabledNotifications,
      NotificationFamily.ApplicationUpdate,
    ),
    jobAlerts: getEnabledNotificationFamilyValue(
      enabledNotifications,
      NotificationFamily.JobAlert,
    ),
  };
};
