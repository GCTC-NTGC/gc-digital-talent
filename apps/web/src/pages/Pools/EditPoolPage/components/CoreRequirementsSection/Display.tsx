import { useIntl } from "react-intl";
import { tv } from "tailwind-variants";

import type { EditPoolCoreRequirementsFragment } from "@gc-digital-talent/graphql";
import { commonMessages, getLocale } from "@gc-digital-talent/i18n";

import ToggleForm from "~/components/ToggleForm/ToggleForm";
import processMessages from "~/messages/processMessages";

import type { DisplayProps } from "../../types";

const grid = tv({
  base: "grid gap-6 xs:grid-cols-2",
  variants: {
    four: {
      true: "sm:grid-cols-4",
      false: "sm:grid-cols-3",
    },
  },
});

const Display = ({
  pool,
  subtitle,
}: DisplayProps<EditPoolCoreRequirementsFragment>) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const { language, securityClearance, location, isRemote } = pool;

  const hasLocation = isRemote || (!!location?.en && !!location?.fr);

  return (
    <>
      {subtitle && <p className="mb-6">{subtitle}</p>}
      <div className={grid({ four: !!location?.[locale] })}>
        <ToggleForm.FieldDisplay
          hasError={!language}
          label={intl.formatMessage(processMessages.languageRequirement)}
        >
          {language?.label?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </ToggleForm.FieldDisplay>
        <ToggleForm.FieldDisplay
          hasError={!securityClearance}
          label={intl.formatMessage(processMessages.securityRequirement)}
        >
          {securityClearance?.label?.localized ??
            intl.formatMessage(commonMessages.notAvailable)}
        </ToggleForm.FieldDisplay>
        {isRemote ? (
          <ToggleForm.FieldDisplay
            hasError={!hasLocation}
            label={intl.formatMessage(processMessages.location)}
          >
            {intl.formatMessage(commonMessages.remote) || notProvided}
          </ToggleForm.FieldDisplay>
        ) : (
          <>
            <ToggleForm.FieldDisplay
              hasError={!hasLocation}
              label={intl.formatMessage(processMessages.location)}
              appendLanguageToLabel={"en"}
            >
              {location?.en ?? notProvided}
            </ToggleForm.FieldDisplay>
            <ToggleForm.FieldDisplay
              hasError={!hasLocation}
              label={intl.formatMessage(processMessages.location)}
              appendLanguageToLabel={"fr"}
            >
              {location?.fr ?? notProvided}
            </ToggleForm.FieldDisplay>
          </>
        )}
      </div>
    </>
  );
};

export default Display;
