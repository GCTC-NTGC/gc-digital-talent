import IdentificationIcon from "@heroicons/react/24/outline/IdentificationIcon";
import { useIntl } from "react-intl";
import { useOutletContext } from "react-router";
import { useQuery } from "urql";

import { ROLE_NAME as ROLE } from "@gc-digital-talent/auth";
import { htmlToRichTextJSON, RichTextRenderer } from "@gc-digital-talent/forms";
import type { FragmentType } from "@gc-digital-talent/graphql";
import { getFragment, graphql } from "@gc-digital-talent/graphql";
import { localizedString, commonMessages } from "@gc-digital-talent/i18n";
import {
  Pending,
  NotFound,
  Heading,
  Link,
  Card,
  CardSeparator,
  Ul,
  Container,
} from "@gc-digital-talent/ui";

import BoolCheckIcon from "~/components/BoolCheckIcon/BoolCheckIcon";
import FieldDisplay from "~/components/FieldDisplay/FieldDisplay";
import Hero from "~/components/Hero";
import RequireAuth from "~/components/RequireAuth/RequireAuth";
import SEO from "~/components/SEO/SEO";
import useRequiredParams from "~/hooks/useRequiredParams";
import useRoutes from "~/hooks/useRoutes";

import labels from "./labels";
import type { ContextType } from "./ManageAccessPage/components/types";
import messages from "./messages";

export const DepartmentView_Fragment = graphql(/* GraphQL */ `
  fragment DepartmentView on Department {
    id
    departmentNumber
    name {
      en
      fr
    }
    areaOfSelection {
      en
      fr
    }
    orgIdentifier
    size {
      value
      label {
        localized
      }
    }
    isCorePublicAdministration
    isCentralAgency
    isScience
    isRegulatory
  }
`);

interface ViewDepartmentProps {
  query: FragmentType<typeof DepartmentView_Fragment>;
}

export const ViewDepartmentForm = ({ query }: ViewDepartmentProps) => {
  const intl = useIntl();
  const paths = useRoutes();
  const department = getFragment(DepartmentView_Fragment, query);
  const notProvided = intl.formatMessage(commonMessages.notProvided);
  const { canEditAdmin } = useOutletContext<ContextType>();

  return (
    <>
      <Heading
        rank="h2"
        color="secondary"
        icon={IdentificationIcon}
        className="mt-0 mb-9 font-normal xs:justify-start xs:text-left"
      >
        {intl.formatMessage({
          defaultMessage: "Department information",
          id: "eNTKLK",
          description: "Heading for the 'create a department' form",
        })}
      </Heading>
      <Card>
        <div className="grid gap-6 xs:grid-cols-2">
          <FieldDisplay
            label={intl.formatMessage(commonMessages.name)}
            appendLanguageToLabel={"en"}
          >
            {department.name.en}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(commonMessages.name)}
            appendLanguageToLabel={"fr"}
          >
            {department.name.fr}
          </FieldDisplay>
          <FieldDisplay label={intl.formatMessage(labels.departmentNumber)}>
            {department.departmentNumber}
          </FieldDisplay>
          <FieldDisplay label={intl.formatMessage(labels.orgIdentifier)}>
            {department.orgIdentifier ?? notProvided}
          </FieldDisplay>
          <FieldDisplay label={intl.formatMessage(labels.departmentType)}>
            <Ul unStyled space="md">
              <li>
                <BoolCheckIcon value={department.isCorePublicAdministration}>
                  {intl.formatMessage(labels.corePublicAdmin)}
                </BoolCheckIcon>
              </li>
              <li>
                <BoolCheckIcon value={department.isCentralAgency}>
                  {intl.formatMessage(labels.centralAgency)}
                </BoolCheckIcon>
              </li>
              <li>
                <BoolCheckIcon value={department.isScience}>
                  {intl.formatMessage(labels.science)}
                </BoolCheckIcon>
              </li>
              <li>
                <BoolCheckIcon value={department.isRegulatory}>
                  {intl.formatMessage(labels.regulatory)}
                </BoolCheckIcon>
              </li>
            </Ul>
          </FieldDisplay>
          <FieldDisplay label={intl.formatMessage(labels.departmentSize)}>
            {localizedString(department.size?.label.localized, {
              intl,
              fallback: notProvided,
            })}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(labels.areaOfSelection)}
            appendLanguageToLabel={"en"}
          >
            {department.areaOfSelection?.en ? (
              <RichTextRenderer
                node={htmlToRichTextJSON(department.areaOfSelection.en)}
              />
            ) : (
              notProvided
            )}
          </FieldDisplay>
          <FieldDisplay
            label={intl.formatMessage(labels.areaOfSelection)}
            appendLanguageToLabel={"fr"}
          >
            {department.areaOfSelection?.fr ? (
              <RichTextRenderer
                node={htmlToRichTextJSON(department.areaOfSelection.fr)}
              />
            ) : (
              notProvided
            )}
          </FieldDisplay>
        </div>
        {canEditAdmin && (
          <>
            <CardSeparator />
            <div className="flex justify-center xs:justify-start">
              <Link
                href={paths.departmentUpdate(department.id)}
                className="font-bold"
              >
                {intl.formatMessage({
                  defaultMessage: "Edit department information",
                  id: "os2TYf",
                  description: "Link to edit the currently viewed department",
                })}
              </Link>
            </div>
          </>
        )}
      </Card>
    </>
  );
};

interface RouteParams extends Record<string, string> {
  departmentId: string;
}

const Department_Query = graphql(/* GraphQL */ `
  query ViewDepartmentPage($id: UUID!) {
    department(id: $id) {
      name {
        localized
      }
      ...DepartmentView
    }
  }
`);

const UpdateDepartmentPage = () => {
  const intl = useIntl();
  const { departmentId } = useRequiredParams<RouteParams>("departmentId");
  const [{ data: departmentData, fetching, error }] = useQuery({
    query: Department_Query,
    variables: { id: departmentId },
  });

  const {
    departmentName,
    navigationCrumbs: baseCrumbs,
    navTabs,
  } = useOutletContext<ContextType>();

  const crumbs = [...(baseCrumbs ?? [])];

  return (
    <>
      <SEO title={departmentName} />
      <Hero
        title={
          fetching ? intl.formatMessage(commonMessages.loading) : departmentName
        }
        crumbs={crumbs}
        navTabs={navTabs}
      />
      <Container className="my-18">
        <Pending fetching={fetching} error={error}>
          {departmentData?.department ? (
            <ViewDepartmentForm query={departmentData?.department} />
          ) : (
            <NotFound
              headingMessage={intl.formatMessage(commonMessages.notFound)}
            >
              <p>
                {intl.formatMessage(messages.departmentNotFound, {
                  departmentId,
                })}
              </p>
            </NotFound>
          )}
        </Pending>
      </Container>
    </>
  );
};

const Component = () => {
  const { teamId } = useOutletContext<ContextType>();

  // wait for outlet to load
  if (teamId === undefined) {
    return null;
  }

  return (
    <RequireAuth
      rolesRequirements={[
        { name: ROLE.PlatformAdmin },
        { name: ROLE.DepartmentAdmin },
        { name: ROLE.DepartmentHRAdvisor },
      ]}
    >
      <UpdateDepartmentPage />
    </RequireAuth>
  );
};

Component.displayName = "AdminUpdateDepartmentPage";

export default Component;
