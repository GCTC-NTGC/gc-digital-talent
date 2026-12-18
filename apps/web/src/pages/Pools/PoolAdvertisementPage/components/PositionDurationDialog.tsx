import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import { useIntl } from "react-intl";

import { Button, Dialog, IconButton } from "@gc-digital-talent/ui";

const PositionDurationDialog = () => {
  const intl = useIntl();

  const heading = intl.formatMessage({
    defaultMessage: "About position duration",
    id: "Rap0A9",
    description: "Heading for the position duration dialog",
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
                "Job opportunities on this platform may or may not have a preset end date.",
              id: "WDViUN",
              description: "Explaining a process position duration",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Indeterminate:</strong> The job has no preset end date and no fixed duration.",
              id: "fcyUCF",
              description: "Explaining indeterminate position duration",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Specified period:</strong> The job is for a definite period of time with a preset end date.",
              id: "yP3pyC",
              description: "Explaining specific period position duration",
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

export default PositionDurationDialog;
