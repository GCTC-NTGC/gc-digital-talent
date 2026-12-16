import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import { useIntl } from "react-intl";

import { commonMessages } from "@gc-digital-talent/i18n";
import { Button, Dialog, IconButton } from "@gc-digital-talent/ui";

const ProcessIntentDialog = () => {
  const intl = useIntl();

  const heading = intl.formatMessage({
    defaultMessage: "Intent of the process",
    id: "Evx+Xz",
    description: "Heading for the process intent dialog",
  });

  return (
    <Dialog.Root>
      <Dialog.Trigger>
        <IconButton
          color="primary"
          icon={InformationCircleIcon}
          label={heading}
        />
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header>{heading}</Dialog.Header>
        <Dialog.Body>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "Recruitment opportunities on this platform can be advertised for a variety of purposes.",
              id: "mroQQ6",
              description: "Explaining process intent, paragraph one",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "Organizations advertising the job opportunity can specify their intent as one of the following",
              id: "qtBaLG",
              description: "Explaining process intent, paragraph two",
            }) + intl.formatMessage(commonMessages.dividingColon)}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Hire for specific position:</strong> The intended outcome is to staff a set number of positions that already exist within the organization. A pool of qualified candidates may be established for future opportunities.",
              id: "J/MyjL",
              description:
                "Explaining a process for the intent of specific positions",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Create a pool of candidates:</strong> The intended outcome is to identify and assess candidates who may be considered for future staffing opportunities. Pools may be used by various departments to staff similar positions.",
              id: "X0BQfY",
              description:
                "Explaining a process for the intent of a pool of candidates",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Anticipatory process:</strong> The intended outcome is to fully or partially assess candidates in anticipation of future staffing needs. Qualified candidates may be placed in a pool for consideration when opportunities arise. In some cases, departments may run an anticipatory process ahead of creating a new position within the organization.",
              id: "2qaJjV",
              description:
                "Explaining a process for the intent of an anticipatory process",
            })}
          </p>
          <Dialog.Footer>
            <Dialog.Close>
              <Button color="primary">
                {intl.formatMessage({
                  defaultMessage: "Close",
                  id: "4p0QdF",
                  description: "Button text used to close an open modal",
                })}
              </Button>
            </Dialog.Close>
          </Dialog.Footer>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default ProcessIntentDialog;
