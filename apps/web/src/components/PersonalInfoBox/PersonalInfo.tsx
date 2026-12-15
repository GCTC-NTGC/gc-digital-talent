import { useIntl } from "react-intl";

import { getFragment, type FragmentType } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Link } from "@gc-digital-talent/ui";

import { getFullNameLabel } from "~/utils/nameUtils";

import { PersonalInfoBox_Fragment } from "./PersonalInfoBox";

const Name = ({
  query,
}: {
  query: FragmentType<typeof PersonalInfoBox_Fragment>;
}) => {
  const intl = useIntl();
  const personalInfo = getFragment(PersonalInfoBox_Fragment, query);
  return (
    <span>
      {getFullNameLabel(personalInfo.firstName, personalInfo.lastName, intl)}
    </span>
  );
};

const Details = ({
  query,
}: {
  query: FragmentType<typeof PersonalInfoBox_Fragment>;
}) => {
  const intl = useIntl();
  const personalInfo = getFragment(PersonalInfoBox_Fragment, query);
  return (
    <>
      {personalInfo.email ? (
        <p>
          <Link href={`mailto:${personalInfo.email}`} color="black">
            {personalInfo.email}
          </Link>
        </p>
      ) : null}
      {personalInfo.telephone ? (
        <p>{personalInfo.telephone}</p>
      ) : (
        <p>
          {intl.formatMessage(commonMessages.telephone) +
            intl.formatMessage(commonMessages.dividingColon) +
            intl.formatMessage(commonMessages.notProvided)}
        </p>
      )}
      <p>
        {intl.formatMessage({
          defaultMessage: "Preferred contact language",
          id: "AumMAr",
          description:
            "Legend text for required language preference in getting started form",
        }) +
          intl.formatMessage(commonMessages.dividingColon) +
          (personalInfo.preferredLang?.label.localized ??
            intl.formatMessage(commonMessages.notProvided))}
      </p>
    </>
  );
};

export default {
  Name,
  Details,
};
