import QueueListIcon from "@heroicons/react/24/outline/QueueListIcon";
import { useIntl } from "react-intl";

import type { FragmentType } from "@gc-digital-talent/graphql";
import { graphql, getFragment } from "@gc-digital-talent/graphql";
import { commonMessages } from "@gc-digital-talent/i18n";
import { Card, Heading, Link } from "@gc-digital-talent/ui";

import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import jobPosterTemplateMessages from "~/messages/jobPosterTemplateMessages";

import sections from "../sections";

const JobPosterTemplateBasicDetails_Fragment = graphql(/* GraphQL */ `
  fragment JobPosterTemplateBasicDetails on JobPosterTemplate {
    name {
      localized
    }
    description {
      localized
    }
    classification {
      displayName
    }
    workStream {
      name {
        localized
      }
    }
    supervisoryStatus {
      label {
        localized
      }
    }
    workDescription {
      localized
    }
    referenceId
  }
`);

interface BasicDetailsProps {
  jobPosterTemplateQuery: FragmentType<
    typeof JobPosterTemplateBasicDetails_Fragment
  >;
}

const BasicDetails = ({ jobPosterTemplateQuery }: BasicDetailsProps) => {
  const intl = useIntl();
  const jobPosterTemplate = getFragment(
    JobPosterTemplateBasicDetails_Fragment,
    jobPosterTemplateQuery,
  );

  const workDescriptionUrl = jobPosterTemplate.workDescription?.localized;

  return (
    <>
      <Heading
        icon={QueueListIcon}
        size="h2"
        color="secondary"
        className="mt-0 mb-6"
      >
        {intl.formatMessage(sections.basicDetails.title)}
      </Heading>
      <Card space="lg">
        {/* Fieldset */}
        <div className="grid gap-6 xs:grid-cols-2 sm:grid-cols-3">
          <FieldDisplay
            label={intl.formatMessage(jobPosterTemplateMessages.jobTitle)}
            className="xs:col-span-2 sm:col-span-3"
          >
            {jobPosterTemplate.name?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(jobPosterTemplateMessages.description)}
            className="xs:col-span-2 sm:col-span-3"
          >
            {jobPosterTemplate.description?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(jobPosterTemplateMessages.classification)}
          >
            {jobPosterTemplate.classification?.displayName ??
              intl.formatMessage(commonMessages.notFound)}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(jobPosterTemplateMessages.workStream)}
          >
            {jobPosterTemplate.workStream?.name?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(jobPosterTemplateMessages.typeOfRole)}
          >
            {jobPosterTemplate.supervisoryStatus?.label?.localized ??
              intl.formatMessage(commonMessages.notAvailable)}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(
              jobPosterTemplateMessages.genericWorkDescription,
            )}
          >
            {workDescriptionUrl ? (
              <Link href={workDescriptionUrl} external newTab>
                <span className="font-bold">
                  {intl.formatMessage({
                    defaultMessage: "View on GCPedia*",
                    id: "FAioB7",
                    description:
                      "Link text displayed on the job poster template 'generic work description' field. With an asterisk for fine print.",
                  })}
                </span>
              </Link>
            ) : (
              intl.formatMessage(commonMessages.notFound)
            )}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(jobPosterTemplateMessages.referenceId)}
          >
            {jobPosterTemplate.referenceId}
          </FieldDisplay>
        </div>
        <div className="mt-6 text-sm text-gray-500 dark:text-gray-200">
          {intl.formatMessage({
            defaultMessage:
              "* Please note that this resource is only available to Government of Canada employees on official networks.",
            id: "XRqYGj",
            description:
              "Fine print displayed on the job poster template about a resource only being available on official networks",
          })}
        </div>
      </Card>
    </>
  );
};

export default BasicDetails;
