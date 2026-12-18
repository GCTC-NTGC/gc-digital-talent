import InformationCircleIcon from "@heroicons/react/24/solid/InformationCircleIcon";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";

import {
  commonMessages,
  getLocale,
  type Locales,
} from "@gc-digital-talent/i18n";
import { Button, Dialog, IconButton, Link } from "@gc-digital-talent/ui";

import processMessages from "~/messages/processMessages";

const prescribedPresenceLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    href={
      locale === "en"
        ? "https://www.canada.ca/en/government/publicservice/workforce/direction-prescribed-presence-workplace.html"
        : "https://www.canada.ca/fr/gouvernement/fonctionpublique/effectif/orientation-concernant-presence-prescrite-lieu-travail.html"
    }
  >
    {chunks}
  </Link>
);

const teleworkLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    href={
      locale === "en"
        ? "https://www.tbs-sct.canada.ca/pol/doc-eng.aspx?id=32636"
        : "https://www.tbs-sct.canada.ca/pol/doc-fra.aspx?id=32636"
    }
  >
    {chunks}
  </Link>
);

const a11yPassportLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    href={
      locale === "en"
        ? "https://www.canada.ca/en/government/publicservice/wellness-inclusion-diversity-public-service/diversity-inclusion-public-service/accessibility-public-service/government-canada-workplace-accessibility-passport.html"
        : "https://www.canada.ca/fr/gouvernement/fonctionpublique/mieux-etre-inclusion-diversite-fonction-publique/diversite-equite-matiere-emploi/accessibilite-fonction-publique/passeport-accessibilite-milieu-travail-gouvernement-canada.html"
    }
  >
    {chunks}
  </Link>
);

const OfficePresenceDialog = () => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const heading = intl.formatMessage(processMessages.officePresence);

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
                "Job opportunities on this platform have a variety of possible in-office presence requirements. Departments may change the office presence requirements if needed. Here are definitions for each possibility",
              id: "mynTno",
              description:
                "Lead-in text explaining in-office presence requirements for a process",
            }) + intl.formatMessage(commonMessages.dividingColon)}
          </p>
          <p className="mb-3">
            {intl.formatMessage(
              {
                defaultMessage:
                  "<strong>Remote work permitted:</strong> Successful candidates residing in locations 125 km or more from the designated office location may not be required to relocate and may continue to work remotely, pending management approval. Successful candidates who reside within the distance limit may be expected to work onsite in accordance with the <link>Direction on Prescribed Presence in the Workplace</link>.",
                id: "RGnU7Q",
                description: "Explaining a process with permitted remote work",
              },
              {
                link: (chunks: ReactNode) =>
                  prescribedPresenceLink(locale, chunks),
              },
            )}
          </p>
          <p className="mb-3">
            {intl.formatMessage(
              {
                defaultMessage:
                  "<strong>Hybrid presence:</strong> Successful candidates are expected to work onsite in accordance with the <link>Direction on Prescribed Presence in the Workplace</link>. Those who reside 125 km or more from the designated office location may be required to relocate.",
                id: "nPUfGB",
                description:
                  "Explaining a process with hybrid office presence work",
              },
              {
                link: (chunks: ReactNode) =>
                  prescribedPresenceLink(locale, chunks),
              },
            )}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Full on-site presence required:</strong> Successful candidates are required to work onsite. Remote work is only permitted as an exception with management approval. Successful candidates are required to reside within commutable distance of the designated office location.",
              id: "/oHWpx",
              description:
                "Explaining a process with full on-site work requirements",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage({
              defaultMessage:
                "<strong>Accommodation measures:</strong> In limited cases, employees with approved accommodation measures may receive temporary or permanent exceptions to the location of work requirements. Accommodation measures may be discussed directly with the hiring department.",
              id: "Snvwlq",
              description:
                "Explaining a process office presence accommodations",
            })}
          </p>
          <p className="mb-3">
            {intl.formatMessage(
              {
                defaultMessage:
                  "For more information, refer to the <teleworkLink>Directive on Telework</teleworkLink> and the <passportLink>Government of Canada Workplace Accessibility Passport</passportLink>.",
                id: "mT5ywM",
                description:
                  "Trailing sentence for more information about telework and accommodations",
              },
              {
                teleworkLink: (chunks: ReactNode) =>
                  teleworkLink(locale, chunks),
                passportLink: (chunks: ReactNode) =>
                  a11yPassportLink(locale, chunks),
              },
            )}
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

export default OfficePresenceDialog;
