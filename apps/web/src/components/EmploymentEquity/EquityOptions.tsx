import { useState, type ReactNode } from "react";
import { useIntl } from "react-intl";

import type {
  IndigenousCommunity,
  UpdateUserAsUserInput,
} from "@gc-digital-talent/graphql";
import { notEmpty } from "@gc-digital-talent/helpers";
import type { GenericLocalizedEnum, Locales } from "@gc-digital-talent/i18n";
import {
  commonMessages,
  getEmploymentEquityStatement,
  getLocale,
} from "@gc-digital-talent/i18n";
import { toast } from "@gc-digital-talent/toast";
import {
  Notice,
  Heading,
  Accordion,
  Loading,
  Link,
  Ol,
} from "@gc-digital-talent/ui";

import profileMessages from "~/messages/profileMessages";

import EquityOption from "./EquityOption";
import IndigenousEquityOption from "./IndigenousEquityOption";
import type { EquityKeys, UserMutationPromise } from "./types";

interface EquityOptionsProps {
  hasDisability?: boolean | null;
  indigenousCommunities?:
    | (GenericLocalizedEnum<IndigenousCommunity> | null | undefined)[]
    | null;
  indigenousDeclarationSignature?: string | null;
  isVisibleMinority?: boolean | null;
  isWoman?: boolean | null;
  isDisabled?: boolean;
  onAdd: (key: EquityKeys) => UserMutationPromise;
  onRemove: (key: EquityKeys) => UserMutationPromise;
  onUpdate: (data: UpdateUserAsUserInput) => UserMutationPromise;
  inApplication: boolean;
}

const resolveMaybe = (value: boolean | null | undefined): boolean => !!value;
const resolveMaybeArray = <T,>(
  value: (T | null | undefined)[] | null | undefined,
): T[] => {
  return value?.filter(notEmpty) ?? [];
};

type AccordionItems = "available_options" | "";

const employmentEquityActLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    newTab
    href={
      locale === "en"
        ? "https://laws-lois.justice.gc.ca/eng/acts/e-5.401/page-1.html"
        : "https://laws-lois.justice.gc.ca/fra/lois/e-5.401/page-1.html"
    }
  >
    {chunks}
  </Link>
);

const EquityOptions = ({
  hasDisability,
  indigenousCommunities,
  indigenousDeclarationSignature,
  isVisibleMinority,
  isWoman,
  onAdd,
  onRemove,
  onUpdate,
  isDisabled,
  inApplication,
}: EquityOptionsProps) => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const [accordionOpen, setAccordionOpen] = useState<AccordionItems>(""); // Start with accordion closed

  const resolvedDisability = resolveMaybe(hasDisability);
  const resolvedIndigenousCommunities = resolveMaybeArray(
    indigenousCommunities,
  );
  const resolvedMinority = resolveMaybe(isVisibleMinority);
  const resolvedWoman = resolveMaybe(isWoman);

  const isIndigenous = resolvedIndigenousCommunities.length > 0;

  const hasItems =
    resolvedDisability || isIndigenous || resolvedMinority || resolvedWoman;

  const itemsAvailable =
    !resolvedDisability || !isIndigenous || !resolvedMinority || !resolvedWoman;

  const countRemainingOptions = [
    resolvedDisability,
    isIndigenous,
    resolvedMinority,
    resolvedWoman,
  ].filter((option) => {
    return !option;
  }).length;

  const handleOptionSave = async (key: EquityKeys, value: boolean) => {
    const handler = value ? onAdd : onRemove;
    return handler(key)
      .then((response) => {
        if (response) {
          toast.success(
            intl.formatMessage({
              defaultMessage:
                "Diversity, equity, and inclusion information updated successfully!",
              id: "LCVNJq",
              description:
                "Message displayed when a user successfully updates their diversity, equity, and inclusion information.",
            }),
          );
        }
      })
      .catch(() => {
        toast.error(intl.formatMessage(profileMessages.updatingFailed));
      });
  };

  const handleError = () => {
    toast.error(intl.formatMessage(profileMessages.updatingFailed));
  };

  const handleMultipleFieldSave = async (data: UpdateUserAsUserInput) => {
    return onUpdate(data)
      .then((res) => {
        if (res) toast.success(intl.formatMessage(profileMessages.userUpdated));
        else {
          handleError();
        }
      })
      .catch(handleError);
  };

  return (
    <>
      <Heading
        className="mt-12 mb-6"
        rank={inApplication ? "h4" : "h3"}
        size={inApplication ? "h6" : "h4"}
      >
        {intl.formatMessage({
          defaultMessage: "Your equity options",
          id: "6Ji7g2",
          description:
            "Title for the subsection for viewing/selecting employment equity",
        })}
      </Heading>
      {isDisabled && (
        <div className="fixed -inset-6 top-12 z-[2] flex items-center justify-center bg-white dark:bg-gray-600">
          <Loading inline>
            {intl.formatMessage(commonMessages.searching)}
          </Loading>
        </div>
      )}
      {hasItems ? (
        <div className="grid gap-3">
          {isIndigenous && (
            <IndigenousEquityOption
              disabled={isDisabled}
              option="indigenous"
              indigenousCommunities={resolvedIndigenousCommunities}
              signature={indigenousDeclarationSignature ?? undefined}
              onSave={(newValues) => handleMultipleFieldSave(newValues)}
              title={intl.formatMessage(
                getEmploymentEquityStatement("indigenous"),
              )}
            />
          )}
          {hasDisability && (
            <EquityOption
              disabled={isDisabled}
              option="disability"
              isAdded={resolvedDisability}
              onSave={(newValue) => handleOptionSave("hasDisability", newValue)}
              title={intl.formatMessage(
                getEmploymentEquityStatement("disability"),
              )}
            />
          )}
          {isVisibleMinority && (
            <EquityOption
              disabled={isDisabled}
              option="minority"
              isAdded={resolvedMinority}
              onSave={(newValue) =>
                handleOptionSave("isVisibleMinority", newValue)
              }
              title={intl.formatMessage(
                getEmploymentEquityStatement("minority"),
              )}
            />
          )}
          {isWoman && (
            <EquityOption
              disabled={isDisabled}
              option="woman"
              isAdded={resolvedWoman}
              onSave={(newValue) => handleOptionSave("isWoman", newValue)}
              title={intl.formatMessage(getEmploymentEquityStatement("woman"))}
            />
          )}
        </div>
      ) : (
        <Notice.Root>
          <Notice.Content>
            <p className="text-center">
              {intl.formatMessage({
                defaultMessage:
                  "You haven't added any equity options to your profile.",
                id: "a6FJwN",
                description:
                  "Message when user has not selected as being in any employment equity groups.",
              })}
            </p>
          </Notice.Content>
        </Notice.Root>
      )}
      <Accordion.Root
        type="single"
        value={accordionOpen}
        onValueChange={(value: AccordionItems) => setAccordionOpen(value)}
        collapsible
      >
        <Accordion.Item value="available_options" className="pt-6">
          <Accordion.Trigger as="h4">
            {accordionOpen
              ? intl.formatMessage(
                  {
                    defaultMessage:
                      "Hide available equity options ({optionCount})",
                    id: "i+C29d",
                    description:
                      "Heading for closing the accordion with available employment equity options.",
                  },
                  {
                    optionCount: countRemainingOptions,
                  },
                )
              : intl.formatMessage(
                  {
                    defaultMessage:
                      "Show available equity options ({optionCount})",
                    id: "OaaW6Y",
                    description:
                      "Heading for opening the accordion with available employment equity options.",
                  },
                  {
                    optionCount: countRemainingOptions,
                  },
                )}
          </Accordion.Trigger>
          <Accordion.Content>
            {itemsAvailable || !hasItems ? (
              <div className="grid gap-3">
                {!isIndigenous ? (
                  <IndigenousEquityOption
                    disabled={isDisabled}
                    option="indigenous"
                    indigenousCommunities={resolvedIndigenousCommunities}
                    signature={indigenousDeclarationSignature ?? undefined}
                    onSave={(newValues) => handleMultipleFieldSave(newValues)}
                    title={intl.formatMessage({
                      defaultMessage: "Indigenous Peoples",
                      id: "HB7Pty",
                      description: "Title of Indigenous identity",
                    })}
                    description={intl.formatMessage({
                      defaultMessage:
                        "An Indigenous person is a North American Indian or a member of a First Nation, Métis or Inuit. North American Indians or members of a First Nation include status, treaty or registered Indians, as well as non-status and non-registered Indians.",
                      id: "eMijB0",
                      description: "Definition of Indigenous identity",
                    })}
                  />
                ) : null}
                {!resolvedDisability && (
                  <EquityOption
                    disabled={isDisabled}
                    option="disability"
                    isAdded={resolvedDisability}
                    onSave={(newValue) =>
                      handleOptionSave("hasDisability", newValue)
                    }
                    title={intl.formatMessage({
                      defaultMessage: "Persons with disabilities",
                      id: "hnu0R3",
                      description: "Title of Person with a disability",
                    })}
                    description={
                      <>
                        {intl.formatMessage({
                          defaultMessage:
                            "A person with a disability has a long-term or recurring physical, mental, sensory, psychiatric or learning impairment, and:",
                          id: "GHQxHc",
                          description:
                            "Definition of Person with a disability 1",
                        })}
                        <Ol>
                          <li>
                            {intl.formatMessage({
                              defaultMessage:
                                "considers himself or herself to be disadvantaged in employment by reason of that impairment; or",
                              id: "SlFceh",
                              description:
                                "Definition of Person with a disability 2",
                            })}
                          </li>
                          <li>
                            {intl.formatMessage({
                              defaultMessage:
                                "believes that an employer or potential employer is likely to consider him or her to be disadvantaged in employment by reason of that impairment,",
                              id: "/QfyI9",
                              description:
                                "Definition of Person with a disability 3",
                            })}
                          </li>
                        </Ol>
                        {intl.formatMessage({
                          defaultMessage:
                            "and includes persons whose functional limitations owing to their impairment have been accommodated in their current job or workplace.",
                          id: "mWijX9",
                          description:
                            "Definition of Person with a disability 4",
                        })}
                      </>
                    }
                  />
                )}
                {!resolvedMinority && (
                  <EquityOption
                    disabled={isDisabled}
                    option="minority"
                    isAdded={resolvedMinority}
                    onSave={(newValue) =>
                      handleOptionSave("isVisibleMinority", newValue)
                    }
                    title={intl.formatMessage({
                      defaultMessage: "Members of visible minorities",
                      id: "BbAuZH",
                      description: "Title of Visible minority",
                    })}
                    description={intl.formatMessage({
                      defaultMessage:
                        "A person in a visible minority group in Canada is someone (other than an Indigenous person) who is non-Caucasian in race or non-white in colour, regardless of place of birth.",
                      id: "NwAmEl",
                      description: "Definition of Visible minority",
                    })}
                  />
                )}
                {!resolvedWoman && (
                  <EquityOption
                    disabled={isDisabled}
                    option="woman"
                    isAdded={resolvedWoman}
                    onSave={(newValue) => handleOptionSave("isWoman", newValue)}
                    title={intl.formatMessage({
                      defaultMessage: "Women",
                      id: "QDlA9t",
                      description: "Title of the Woman category",
                    })}
                    description={intl.formatMessage(
                      {
                        defaultMessage:
                          "Women are members of a designated group under the <link>Employment Equity Act</link>.",
                        id: "T2HUOB",
                        description: "Definition of the Woman category",
                      },
                      {
                        link: (chunks: ReactNode) =>
                          employmentEquityActLink(locale, chunks),
                      },
                    )}
                  />
                )}
              </div>
            ) : (
              <Notice.Root>
                <Notice.Content>
                  <p>
                    {intl.formatMessage({
                      defaultMessage:
                        "There are no available employment equity options.",
                      id: "px7yu1",
                      description:
                        "Message displayed when there are no employment equity categories available to be added.",
                    })}
                  </p>
                </Notice.Content>
              </Notice.Root>
            )}
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </>
  );
};

export default EquityOptions;
