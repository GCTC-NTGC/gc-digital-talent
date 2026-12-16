import type { ReactNode } from "react";
import { useState } from "react";
import { useIntl } from "react-intl";
import { useQuery } from "urql";

import type { ReviewTalentRequestDialogQuery } from "@gc-digital-talent/graphql";
import { graphql } from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  localizedString,
  commonMessages,
  getEmploymentDuration,
} from "@gc-digital-talent/i18n";
import {
  Accordion,
  Button,
  Chip,
  Dialog,
  Pending,
  Separator,
  ThrowNotFound,
  Ul,
} from "@gc-digital-talent/ui";

import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import { deriveSingleString } from "~/components/ReviewApplicationPreviewList/utils";
import talentRequestMessages from "~/messages/talentRequestMessages";
import {
  equitySelectionsToDescriptions,
  hasDiplomaToEducationLevel,
  positionDurationToEmploymentDuration,
  positionTypeToYesNoSupervisoryStatement,
  TALENT_REQUEST_STATUS_COLOUR_MAP,
} from "~/utils/talentRequestUtils";

const ReviewTalentRequestDialog_Query = graphql(/* GraphQL */ `
  query ReviewTalentRequestDialog($id: UUID!) {
    talentRequest(id: $id) {
      id
      reason {
        label {
          localized
        }
      }
      talentRequestStatus {
        value
        label {
          localized
        }
      }
      additionalComments
      applicantFilter {
        hasDiploma
        qualifiedInClassifications {
          groupAndLevel
        }
        qualifiedInWorkStreams {
          name {
            localized
          }
        }
        languageAbility {
          label {
            localized
          }
        }
        positionDuration
        skills {
          id
          name {
            localized
          }
        }
        equity {
          isWoman
          hasDisability
          isIndigenous
          isVisibleMinority
        }
        locationPreferences {
          value
          label {
            localized
          }
        }
        operationalRequirements {
          value
          label {
            localized
          }
        }
      }
      jobTitle
      positionType {
        value
      }
    }
  }
`);

interface ReviewTalentRequestDialogContentProps {
  request: NonNullable<ReviewTalentRequestDialogQuery["talentRequest"]>;
}

const ReviewTalentRequestDialogContent = ({
  request,
}: ReviewTalentRequestDialogContentProps) => {
  const intl = useIntl();
  const nullMessage = intl.formatMessage({
    defaultMessage: "(None selected)",
    id: "+O6J4u",
    description: "Text shown when the filter was not selected",
  });
  const statusChipSettings = request.talentRequestStatus
    ? {
        color:
          TALENT_REQUEST_STATUS_COLOUR_MAP[request.talentRequestStatus.value],
        label: request.talentRequestStatus.label.localized,
      }
    : null;
  const classifications = unpackMaybes(
    request.applicantFilter?.qualifiedInClassifications,
  );
  const workStreams = unpackMaybes(
    request.applicantFilter?.qualifiedInWorkStreams,
  );
  const equityDescriptions = equitySelectionsToDescriptions(
    request.applicantFilter?.equity,
    intl,
  );

  return (
    <>
      <div className="flex flex-col">
        <div className="flex flex-col gap-6 xs:flex-row">
          <div className="flex-grow-2">
            <FieldDisplay
              label={intl.formatMessage(talentRequestMessages.requestPurpose)}
            >
              {localizedString(request.reason?.label.localized, {
                intl,
                fallback: nullMessage,
              })}
            </FieldDisplay>
          </div>
          {statusChipSettings ? (
            <div className="xs:self-center">
              <Chip color={statusChipSettings.color}>
                {statusChipSettings.label}
              </Chip>
            </div>
          ) : null}
        </div>
        <Separator decorative space="sm" />
        <div className="grid grid-cols-1 gap-6 xs:grid-cols-2">
          <FieldDisplay
            label={intl.formatMessage(talentRequestMessages.classification)}
          >
            {classifications.length > 0
              ? deriveSingleString(
                  classifications,
                  ({ groupAndLevel }): string => groupAndLevel,
                )
              : nullMessage}
          </FieldDisplay>

          <FieldDisplay
            label={intl.formatMessage(talentRequestMessages.jobTitle)}
          >
            {request.jobTitle ?? nullMessage}
          </FieldDisplay>

          <FieldDisplay
            label={intl.formatMessage(talentRequestMessages.workStream)}
          >
            {workStreams.length > 0
              ? deriveSingleString(workStreams, (stream) =>
                  localizedString(stream.name?.localized, {
                    intl,
                    fallback: "",
                  }),
                )
              : nullMessage}
          </FieldDisplay>

          <FieldDisplay
            label={intl.formatMessage(talentRequestMessages.languageProfile)}
          >
            {localizedString(
              request.applicantFilter?.languageAbility?.label.localized,
              { intl, fallback: nullMessage },
            )}
          </FieldDisplay>

          <FieldDisplay
            className="xs:col-span-2"
            label={intl.formatMessage(talentRequestMessages.supervisoryStatus)}
          >
            {request.positionType
              ? positionTypeToYesNoSupervisoryStatement(
                  request.positionType.value,
                  intl,
                )
              : nullMessage}
          </FieldDisplay>

          <FieldDisplay
            className="xs:col-span-2"
            label={intl.formatMessage(talentRequestMessages.employmentDuration)}
          >
            {
              // has its own null state
              intl.formatMessage(
                getEmploymentDuration(
                  positionDurationToEmploymentDuration(
                    unpackMaybes(request.applicantFilter?.positionDuration),
                  ),
                ),
              )
            }
          </FieldDisplay>

          <FieldDisplay
            className="xs:col-span-2"
            label={intl.formatMessage(
              talentRequestMessages.educationRequirement,
            )}
          >
            {
              // has its own null state
              hasDiplomaToEducationLevel(
                request.applicantFilter?.hasDiploma,
                intl,
              )
            }
          </FieldDisplay>
        </div>
        <Separator decorative space="sm" />

        <Accordion.Root type="multiple" className="m-0">
          <Accordion.Item value="skills">
            <Accordion.Trigger>
              <span>
                {intl.formatMessage(commonMessages.skillRequirements)}
              </span>
              <span
                className="font-normal"
                // oxlint-disable-next-line formatjs/no-literal-string-in-jsx
              >{` (${request.applicantFilter?.skills?.length ?? 0})`}</span>
            </Accordion.Trigger>
            <Accordion.Content>
              {request.applicantFilter?.skills?.length ? (
                <Ul>
                  {request.applicantFilter.skills.map((skill) => (
                    <li key={skill?.id}>
                      {localizedString(skill?.name.localized, {
                        intl,
                        fallback: nullMessage,
                      })}
                    </li>
                  ))}
                </Ul>
              ) : (
                nullMessage
              )}
            </Accordion.Content>
          </Accordion.Item>

          <Accordion.Item value="equity-groups">
            <Accordion.Trigger>
              <span>
                {intl.formatMessage(talentRequestMessages.equityGroups)}
              </span>
              <span
                className="font-normal"
                // oxlint-disable-next-line formatjs/no-literal-string-in-jsx
              >{` (${equityDescriptions.length})`}</span>
            </Accordion.Trigger>
            <Accordion.Content>
              {equityDescriptions.length ? (
                <Ul>
                  {equityDescriptions.map((equityDescription) => (
                    <li key={equityDescription}>{equityDescription}</li>
                  ))}
                </Ul>
              ) : (
                nullMessage
              )}
            </Accordion.Content>
          </Accordion.Item>

          <Accordion.Item value="work-location">
            <Accordion.Trigger>
              <span>
                {intl.formatMessage(talentRequestMessages.workLocation)}
              </span>
              <span
                className="font-normal"
                // oxlint-disable-next-line formatjs/no-literal-string-in-jsx
              >{` (${request.applicantFilter?.locationPreferences?.length ?? 0})`}</span>
            </Accordion.Trigger>
            <Accordion.Content>
              {request.applicantFilter?.locationPreferences?.length ? (
                <Ul>
                  {request.applicantFilter.locationPreferences.map(
                    (locationPreference) => (
                      <li key={locationPreference?.value}>
                        {localizedString(locationPreference?.label.localized, {
                          intl,
                          fallback: nullMessage,
                        })}
                      </li>
                    ),
                  )}
                </Ul>
              ) : (
                nullMessage
              )}
            </Accordion.Content>
          </Accordion.Item>

          <Accordion.Item value="conditions-of-employment">
            <Accordion.Trigger>
              <span>
                {intl.formatMessage(
                  talentRequestMessages.conditionsOfEmployment,
                )}
              </span>
              <span
                className="font-normal"
                // oxlint-disable-next-line formatjs/no-literal-string-in-jsx
              >{` (${request.applicantFilter?.operationalRequirements?.length ?? 0})`}</span>
            </Accordion.Trigger>
            <Accordion.Content>
              {request.applicantFilter?.operationalRequirements?.length ? (
                <Ul>
                  {request.applicantFilter.operationalRequirements.map(
                    (operationalRequirement) => (
                      <li key={operationalRequirement?.value}>
                        {localizedString(
                          operationalRequirement?.label.localized,
                          { intl, fallback: nullMessage },
                        )}
                      </li>
                    ),
                  )}
                </Ul>
              ) : (
                nullMessage
              )}
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>

        <Separator decorative space="sm" />
        <FieldDisplay
          label={intl.formatMessage(talentRequestMessages.additionalComments)}
        >
          {request.additionalComments ??
            intl.formatMessage(commonMessages.notProvided)}
        </FieldDisplay>
      </div>
    </>
  );
};

interface ReviewTalentRequestDialogProps {
  id: string;
  trigger: ReactNode;
}

const ReviewTalentRequestDialog = ({
  id,
  trigger,
}: ReviewTalentRequestDialogProps) => {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const [{ data, fetching, error }] = useQuery({
    query: ReviewTalentRequestDialog_Query,
    variables: {
      id: id,
    },
    pause: !open,
  });

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>{trigger}</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header
          subtitle={intl.formatMessage({
            defaultMessage:
              "See chosen search filters alongside any other information provided with this request.",
            id: "UoUzWJ",
            description: "Subtitle for the 'review talent request' dialog",
          })}
        >
          {intl.formatMessage({
            defaultMessage: "Review a talent request",
            id: "r4IQ0h",
            description: "Title for the 'review talent request' dialog",
          })}
        </Dialog.Header>
        <Dialog.Body>
          <Pending fetching={fetching} error={error} inline={true}>
            {data?.talentRequest ? (
              <ReviewTalentRequestDialogContent request={data.talentRequest} />
            ) : (
              <ThrowNotFound
                message={intl.formatMessage(commonMessages.notFound)}
              />
            )}
          </Pending>
          <Dialog.Footer>
            <Button
              color="warning"
              mode="inline"
              onClick={() => setOpen(false)}
            >
              {intl.formatMessage(commonMessages.cancel)}
            </Button>
          </Dialog.Footer>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default ReviewTalentRequestDialog;
