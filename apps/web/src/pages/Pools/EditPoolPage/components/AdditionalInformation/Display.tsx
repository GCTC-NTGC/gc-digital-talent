import { useIntl } from "react-intl";

import { RichTextRenderer, htmlToRichTextJSON } from "@gc-digital-talent/forms";
import type { EditPoolAdditionalInformationFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";

import ToggleForm from "~/components/ToggleForm/ToggleForm";

import type { DisplayProps } from "../../types";

const Display = ({
  pool,
  subtitle,
}: DisplayProps<EditPoolAdditionalInformationFragment>) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const { additionalInformation } = pool;

  return (
    <>
      {subtitle && <p className="mb-6">{subtitle}</p>}
      <div className="grid gap-6 xs:grid-cols-2">
        <ToggleForm.FieldDisplay
          hasError={!additionalInformation?.en}
          label={intl.formatMessage({
            defaultMessage: "Additional information",
            id: "mNDsLc",
            description: "Label for a process additional information",
          })}
          appendLanguageToLabel={"en"}
        >
          {additionalInformation?.en ? (
            <RichTextRenderer
              node={htmlToRichTextJSON(additionalInformation?.en)}
            />
          ) : (
            notProvided
          )}
        </ToggleForm.FieldDisplay>
        <ToggleForm.FieldDisplay
          hasError={!additionalInformation?.fr}
          label={intl.formatMessage({
            defaultMessage: "Additional information",
            id: "mNDsLc",
            description: "Label for a process additional information",
          })}
          appendLanguageToLabel={"fr"}
        >
          {additionalInformation?.fr ? (
            <RichTextRenderer
              node={htmlToRichTextJSON(additionalInformation?.fr)}
            />
          ) : (
            notProvided
          )}
        </ToggleForm.FieldDisplay>
      </div>
    </>
  );
};

export default Display;
