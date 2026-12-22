import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import { getLocale, type Locales } from "@gc-digital-talent/i18n";
import { Button, Dialog, IconButton, Link } from "@gc-digital-talent/ui";

const relocationLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    href={
      locale === "en"
        ? "https://www.canada.ca/en/treasury-board-secretariat/services/travel-relocation/relocation-work.html"
        : "https://www.canada.ca/fr/secretariat-conseil-tresor/services/deplacements-reinstallation/reinstallation-unite-travail.html"
    }
  >
    {chunks}
  </Link>
);

const OfficeLocationDialog = () => {
  const intl = useIntl();
  const locale = getLocale(intl);

  const heading = intl.formatMessage({
    defaultMessage: "Office location",
    id: "6OfEak",
    description: "Heading for the office location dialog",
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
            {intl.formatMessage(
              {
                defaultMessage:
                  "<strong>Office location:</strong> This is the designated worksite for the position to be staffed, as determined by the hiring organization. Except in cases of approved exceptions, employees will be expected to reside within commuting distance of this location. For information on relocation, visit the Government of Canada’s <link>Relocation for work</link> page.",
                id: "eB06IA",
                description: "Explaining a the office locaton of a process",
              },
              { link: (chunks: ReactNode) => relocationLink(locale, chunks) },
            )}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Various locations:</strong> For pool processes, the location of work will be decided by the organization seeking to make a hire from the pool. For processes hiring for specific positions and listing various locations, this indicates that there are multiple opportunities in different locations across Canada.",
              id: "bYPdXI",
              description: "Explaining a process with various locations",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Yukon:</strong> For positions located in the Yukon, qualified Yukon First Nations will be appointed first, followed by qualified Indigenous persons.",
              id: "IOxF4v",
              description:
                "Explaining a process subject to the Yukon land claim agreement",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Nunavut:</strong> For positions located in Nunavut, qualified Inuit enrolled under the Nunavut Agreement will be appointed first.",
              id: "PvV/S4",
              description:
                "Explaining a process subject to the Nunavut land claim agreement",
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

export default OfficeLocationDialog;
