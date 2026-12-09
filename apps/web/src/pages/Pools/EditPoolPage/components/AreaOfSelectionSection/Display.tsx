import { useIntl } from "react-intl";

import type { EditPoolAreaOfSelectionFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";

import ToggleForm from "~/components/ToggleForm/ToggleForm";

import type { DisplayProps } from "../../types";
import { advertisementScopeLegend } from "./utils";

const Display = ({ pool }: DisplayProps<EditPoolAreaOfSelectionFragment>) => {
  const intl = useIntl();
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const { selectionScope } = pool;

  return (
    <div className="grid gap-6">
      <ToggleForm.FieldDisplay
        hasError={!selectionScope}
        label={intl.formatMessage(advertisementScopeLegend)}
      >
        {selectionScope?.label?.localized ?? notProvided}
      </ToggleForm.FieldDisplay>
    </div>
  );
};

export default Display;
