import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import { useIntl } from "react-intl";

import { commonMessages } from "@gc-digital-talent/i18n";
import { Button, Dialog, IconButton } from "@gc-digital-talent/ui";

const StaffingMechanismDialog = () => {
  const intl = useIntl();

  const heading = intl.formatMessage({
    defaultMessage: "About staffing mechanisms",
    id: "70aOOO",
    description: "Heading for the staffing mechanisms dialog",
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
                "A hiring manager has the flexibility to use different mechanisms to staff a position. The choice depends on various factors, so a job advertisement may list combinations of staffing mechanisms.",
              id: "EcKv31",
              description:
                "Explaining a process staffing mechanisms, paragraph one",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage: "Here are definitions for each mechanism",
              id: "cSErwy",
              description:
                "Explaining a process staffing mechanisms, paragraph two",
            }) + intl.formatMessage(commonMessages.dividingColon)}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Appointment:</strong> The placement of a person into a position in the federal public service under the authority of the <italic>Public Service Employment Act</italic>.",
              id: "rMMl3Q",
              description:
                "Explaining a process staffing mechanisms, appointment",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Deployment:</strong> The permanent movement of a current Government of Canada employee from one position to another at an equivalent group and level. Deployment does not change a person’s employment duration from a specified term to indeterminate. A person who is deployed is no longer the incumbent of their previous position.",
              id: "oSQJZg",
              description:
                "Explaining a process staffing mechanisms, deployment",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Assignment:</strong> The temporary movement of a current Government of Canada employee within the same organization at an equivalent group and level. It cannot extend an employment period. The employee continues to be the incumbent of their original position while on assignment.",
              id: "NOl9zg",
              description:
                "Explaining a process staffing mechanisms, assignment",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Secondment:</strong> The temporary movement of a current Government of Canada employee to another organization for which the Treasury Board is the employer. A secondment cannot result in a promotion or extend an employment period. The employee continues to be the incumbent of their original position while on secondment.",
              id: "Rnv9Zc",
              description:
                "Explaining a process staffing mechanisms, secondment",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Acting:</strong> The temporary appointment of an employee to another position that is at a higher level (that is, it would be considered a promotion if it is a specified term or indeterminate appointment).",
              id: "sfQtKS",
              description: "Explaining a process staffing mechanisms, acting",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Seasonal:</strong> An employment option where the employee has one or more scheduled periods of layoff of at least three consecutive months in each year.",
              id: "5X5A8H",
              description: "Explaining a process staffing mechanisms, seasonal",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Casual:</strong> A short-term employment option to hire a person. A casual worker cannot work more than 90 working days in one calendar year in a given organization, with the exception of the Office of the Chief Electoral Officer. A casual worker is not considered a Government of Canada employee under the <italic>Public Service Employment Act</italic>.",
              id: "UTxh5m",
              description: "Explaining a process staffing mechanisms, casual",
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

export default StaffingMechanismDialog;
