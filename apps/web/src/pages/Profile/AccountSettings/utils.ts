import {
  NotificationFamily,
  type UpdateEnabledNotificationsMutationVariables,
} from "@gc-digital-talent/graphql";

import type { FormValues, NotificationType } from "./types";

const inputNameToFamilyMap: Record<keyof FormValues, NotificationFamily> = {
  systemMessages: NotificationFamily.SystemMessage,
  applicationUpdates: NotificationFamily.ApplicationUpdate,
  jobAlerts: NotificationFamily.JobAlert,
};

export const formValuesToData = (
  values: FormValues,
  includeWorkEmail: boolean,
): UpdateEnabledNotificationsMutationVariables => {
  const data = {
    enabledInAppNotifications: [] as NotificationFamily[],
    enabledContactEmailNotifications: [] as NotificationFamily[],
    enabledWorkEmailNotifications: [] as NotificationFamily[],
  };

  const keys = Object.keys(values) as (keyof FormValues)[];
  keys.forEach((key) => {
    const family = inputNameToFamilyMap[key];
    const enabledTypes = values[key];

    if (family && family !== NotificationFamily.SystemMessage) {
      if (enabledTypes.includes("inApp")) {
        data.enabledInAppNotifications = [
          ...data.enabledInAppNotifications,
          family,
        ];
      }
      if (enabledTypes.includes("contactEmail")) {
        data.enabledContactEmailNotifications = [
          ...data.enabledContactEmailNotifications,
          family,
        ];
      }
      if (enabledTypes.includes("workEmail")) {
        data.enabledWorkEmailNotifications = [
          ...data.enabledWorkEmailNotifications,
          family,
        ];
      }
    }
  });

  return {
    enabledInAppNotifications: data.enabledInAppNotifications,
    enabledEmailNotifications: data.enabledContactEmailNotifications,
    ...(includeWorkEmail && {
      enabledWorkEmailNotifications: data.enabledWorkEmailNotifications,
    }),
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
