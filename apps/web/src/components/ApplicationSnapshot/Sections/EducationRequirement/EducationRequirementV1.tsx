import { useIntl } from "react-intl";

import type {
  FragmentType,
  GroupedExperiencePreviewListFragment,
} from "@gc-digital-talent/graphql";
import {
  getFragment,
  graphql,
  makeFragmentData,
} from "@gc-digital-talent/graphql";
import { unpackMaybes } from "@gc-digital-talent/helpers";
import {
  commonMessages,
  getEducationRequirementOption,
} from "@gc-digital-talent/i18n";

import GroupedExperiencePreviewList, {
  GroupedExperiencePreviewList_Fragment,
} from "~/components/ExperienceListCard/GroupedExperiencePreviewList";
import type { SnapshotExperience } from "~/utils/experienceUtils";

import type { SnapshotProps } from "../types";

const EducationRequirement_PoolCandidateFragment = graphql(/* GraphQL */ `
  fragment EducationRequirement_PoolCandidate on PoolCandidate {
    pool {
      classification {
        group
      }
    }
    educationRequirementExperienceIds
    educationRequirementOption {
      value
    }
  }
`);

export interface EducationRequirementSnapshotV1 {
  experiences?: (SnapshotExperience | null | undefined)[] | null;
}

export interface EducationRequirementV1Props extends SnapshotProps<EducationRequirementSnapshotV1> {
  educationRequirementQuery?: FragmentType<
    typeof EducationRequirement_PoolCandidateFragment
  >;
}

const EducationRequirementV1 = ({
  educationRequirementQuery,
  snapshot,
}: EducationRequirementV1Props) => {
  const intl = useIntl();
  const application = getFragment(
    EducationRequirement_PoolCandidateFragment,
    educationRequirementQuery,
  );

  const classificationGroup = application?.pool.classification?.group ?? "";
  const educationExperiences = unpackMaybes(
    snapshot.experiences?.filter((experience) => {
      return application?.educationRequirementExperienceIds?.includes(
        experience?.id ?? "",
      );
    }),
  );

  return (
    <>
      <p>
        {intl.formatMessage(
          {
            defaultMessage:
              "Requirement selection: <strong>{educationRequirementOption}</strong>.",
            id: "J3Ud6R",
            description:
              "Application snapshot minimum experience section description",
          },
          {
            educationRequirementOption: intl.formatMessage(
              application?.educationRequirementOption
                ? getEducationRequirementOption(
                    application.educationRequirementOption.value,
                    classificationGroup,
                  )
                : commonMessages.notAvailable,
            ),
          },
        )}
      </p>
      {educationExperiences.length ? (
        <>
          <p className="my-6">
            {intl.formatMessage({
              defaultMessage: "Demonstrated with the following experiences:",
              id: "tpTntk",
              description:
                "Lead in text for experiences that demonstrate minimum education experience",
            })}
          </p>
          <GroupedExperiencePreviewList
            experiencesQuery={unpackMaybes(educationExperiences).map((e) =>
              makeFragmentData(
                {
                  ...e,
                  __typename: e.__typename ?? "EducationExperience",
                } as GroupedExperiencePreviewListFragment,
                GroupedExperiencePreviewList_Fragment,
              ),
            )}
            showEdit={false}
          />
        </>
      ) : null}
    </>
  );
};

export default EducationRequirementV1;
