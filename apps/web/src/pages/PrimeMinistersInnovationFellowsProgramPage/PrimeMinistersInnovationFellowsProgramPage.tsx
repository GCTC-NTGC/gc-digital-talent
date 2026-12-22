import BriefcaseIcon from "@heroicons/react/24/outline/BriefcaseIcon";
import CodeBracketSquareIcon from "@heroicons/react/24/outline/CodeBracketSquareIcon";
import InformationCircleIcon from "@heroicons/react/24/outline/InformationCircleIcon";
import ShieldCheckIcon from "@heroicons/react/24/outline/ShieldCheckIcon";
import UserCircleIcon from "@heroicons/react/24/outline/UserCircleIcon";
import { useState, type ReactNode } from "react";
import { useIntl } from "react-intl";

import {
  getLocale,
  navigationMessages,
  uiMessages,
  type Locales,
} from "@gc-digital-talent/i18n";
import {
  Accordion,
  Button,
  CardFlat,
  Container,
  Heading,
  Link,
  Notice,
  Ul,
} from "@gc-digital-talent/ui";

import Hero from "~/components/Hero";
import SEO from "~/components/SEO/SEO";
import useBreadcrumbs from "~/hooks/useBreadcrumbs";
import useRoutes from "~/hooks/useRoutes";
import pageTitles from "~/messages/pageTitles";

const INFORMATION_ID = {
  CONTINUED_EMPLOYMENT: "continued-employment",
  UNCHANGED_SALARY: "unchanged-salary",
  HOST_ORGANIZATION: "host-organization",
  TIME_LIMITED: "time-limited",
  PRECONDITIONS: "preconditions",
} as const;

const informationIds = Object.values(INFORMATION_ID);

const buildCanadaExchangeLink = (locale: Locales, chunks: ReactNode) => (
  <Link
    external
    newTab
    href={
      locale === "en"
        ? "https://www.canada.ca/en/treasury-board-secretariat/services/professional-development/build-canada-exchange.html"
        : "https://www.canada.ca/fr/secretariat-conseil-tresor/services/perfectionnement-professionnel/echanges-batir-canada.html"
    }
  >
    {chunks}
  </Link>
);

export const Component = () => {
  const intl = useIntl();
  const locale = getLocale(intl);
  const paths = useRoutes();
  const [openInformation, setOpenInformation] = useState<string[]>([]);

  const pageTitle = intl.formatMessage(
    pageTitles.primeMinistersInnovationFellowsProgram,
  );

  const desc = intl.formatMessage({
    defaultMessage:
      "Bring your digital expertise. Help build what Canada needs next.",
    id: "ZlGtw1",
    description:
      "Description of Prime Minister's Innovation Fellows Program page",
  });

  const crumbs = useBreadcrumbs({
    crumbs: [
      {
        url: paths.primeMinistersInnovationFellowsProgram(),
        label: pageTitle,
      },
    ],
  });

  const toggleInformation = () => {
    if (openInformation.length > 0) {
      setOpenInformation([]);
    } else {
      setOpenInformation(informationIds);
    }
  };

  return (
    <>
      <SEO title={pageTitle} description={desc} />
      <Hero title={pageTitle} subtitle={desc} crumbs={crumbs} />
      <Container>
        <Heading rank="h2" icon={ShieldCheckIcon} color="secondary">
          {intl.formatMessage({
            defaultMessage: "Contribute to a stronger digital Canada",
            id: "fFl0xX",
            description:
              "Title for information on how to contribute to a stronger digital Canada",
          })}
        </Heading>
        <p className="mb-6">
          {intl.formatMessage({
            defaultMessage:
              "Canada's ability to compete, protect its interests, and deliver for Canadians depends on strong digital capabilities. Building these capabilities requires people with the expertise and experience to take on some of the country's most important challenges.",
            id: "GxdU0u",
            description:
              "Paragraph 1, information on how to contribute to a stronger digital Canada",
          })}
        </p>
        <p className="mb-6">
          {intl.formatMessage({
            defaultMessage:
              "From modernizing the systems and services Canadians depend on to strengthening cybersecurity, advancing emerging technologies and building critical digital infrastructure, the work is consequential. The decisions made today will shape Canada's ability to innovate, adapt, and thrive in the years ahead.",
            id: "nJASd9",
            description:
              "Paragraph 2, information on how to contribute to a stronger digital Canada",
          })}
        </p>
        <Heading rank="h2" color="primary" icon={InformationCircleIcon}>
          {intl.formatMessage({
            defaultMessage:
              "What is the Prime Minister's Innovation Fellows Program?",
            id: "ZoCPb9",
            description:
              "Heading for What is the Prime Minister's Innovation Fellows Program?",
          })}
        </Heading>
        <p className="mb-6">
          {intl.formatMessage({
            defaultMessage:
              "The Prime Minister's Innovation Fellows Program is an opportunity to put specialized expertise to work in service of Canada.",
            id: "+Pfuv4",
            description: "Paragraph 1, information on how it works",
          })}
        </p>
        <p className="mb-6">
          {intl.formatMessage({
            defaultMessage:
              "The program brings experts from industry, academia, and the broader innovation ecosystem into government for targeted, time-limited assignments. Working alongside public servants, fellows bring specialized expertise to complex challenges, advance important initiatives, and help turn priorities into results.",
            id: "MVxuDn",
            description: "Paragraph 2, information on how it works",
          })}
        </p>
        <Heading rank="h3">
          {intl.formatMessage({
            defaultMessage: "The expertise we're looking for",
            id: "8ww99N",
            description: "Heading for the expertise we're looking for",
          })}
        </Heading>
        <p className="mb-6">
          {intl.formatMessage({
            defaultMessage:
              "We're looking for accomplished professionals with demonstrated expertise and a track record of results. Whether you've built products, led complex initiatives, developed technologies, scaled businesses, or advanced your field, you know how to navigate complexity and turn expertise into action.",
            id: "BAuJT9",
            description: "Paragraph 1, the expertise we're looking for",
          })}
        </p>
        <Heading rank="h4">
          {intl.formatMessage({
            defaultMessage: "Areas of interest",
            id: "s/JYJh",
            description: "Heading for areas of interest",
          })}
        </Heading>
        <Ul className="mb-3" space="md">
          <li>
            {intl.formatMessage({
              defaultMessage: "Artificial intelligence and machine learning",
              id: "RiWeqb",
              description: "List item artificial intelligence",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "Cloud computing and IT infrastructure",
              id: "uByJEz",
              description: "List item cloud computing",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "Cybersecurity and information security",
              id: "83YgOT",
              description: "List item cybersecurity",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "Data science, analytics, and data engineering",
              id: "Q70GIS",
              description: "List item data science",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "Digital product management",
              id: "oKwwQp",
              description: "List item digital product management",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "Digital service design and user experience",
              id: "r+7TxC",
              description: "List item digital service design",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage:
                "Digital transformation and business architecture",
              id: "YTVO3X",
              description: "List item digital transformation",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "IT governance, sourcing, and risk management",
              id: "N9R0ns",
              description: "List item IT governance",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage:
                "Software engineering and application development",
              id: "EiPGTu",
              description: "List item software engineering",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage: "Technology strategy and architecture",
              id: "bNTnGr",
              description: "List item technology strategy",
            })}
          </li>
        </Ul>
        <p className="mb-6 text-sm">
          {intl.formatMessage({
            defaultMessage:
              "These areas are illustrative, not exhaustive. Opportunities will depend on program priorities and the expertise needed to advance them.",
            id: "JzJDKL",
            description: "Note for the expertise we're looking for",
          })}
        </p>
        <div className="mb-3 flex flex-col flex-wrap items-baseline gap-x-6 gap-y-3 sm:flex-row sm:justify-between">
          <Heading
            rank="h2"
            color="primary"
            className="mb-0"
            icon={BriefcaseIcon}
          >
            {intl.formatMessage({
              defaultMessage: "How it works",
              id: "xHfMmx",
              description: "Heading for the how it works section",
            })}
          </Heading>
          <p className="mb-6">
            {intl.formatMessage({
              defaultMessage:
                "Fellows take on full-time, targeted, time-limited assignments with federal departments and work alongside public servants on priority digital initiatives.",
              id: "9xd/+L",
              description: "Paragraph 1, how it works",
            })}
          </p>
          <p className="mb-6">
            {intl.formatMessage({
              defaultMessage:
                "Assignments are shaped around the Government of Canada's digital priorities and the expertise needed to advance them. The program is building its pipeline of assignment opportunities, and there may not be an immediate opportunity that aligns with your expertise.",
              id: "/SsJlk",
              description: "Paragraph 2, how it works",
            })}
          </p>
          <p>
            {intl.formatMessage(
              {
                defaultMessage:
                  "For initial opportunities, assignments are expected to be arranged through <link>Build Canada Exchange</link>, a Government of Canada framework that supports temporary assignments between organizations.",
                id: "dmrBFJ",
                description: "Paragraph 3, how it works",
              },
              { link: (chunks) => buildCanadaExchangeLink(locale, chunks) },
            )}
          </p>
          <Heading rank="h3" className="mb-0">
            {intl.formatMessage({
              defaultMessage: "What participation looks like",
              id: "Xd/2qk",
              description: "Heading for the what participation looks like",
            })}
          </Heading>
          <Button mode="inline" onClick={toggleInformation}>
            {openInformation.length > 0
              ? intl.formatMessage(uiMessages.collapseAll)
              : intl.formatMessage(uiMessages.expandAll)}
          </Button>
        </div>
        <Accordion.Root
          mode="card"
          type="multiple"
          value={openInformation}
          onValueChange={setOpenInformation}
          className="mb-18"
        >
          <Accordion.Item value={INFORMATION_ID.CONTINUED_EMPLOYMENT}>
            <Accordion.Trigger>
              {intl.formatMessage({
                defaultMessage: "Continued employment with your organization",
                id: "OfjVQP",
                description:
                  "Heading for information about continued employment",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "You'll maintain your existing employment relationship and remain subject to your sponsoring organization's terms and conditions throughout your assignment.",
                  id: "OlJKdX",
                  description:
                    "Description for information about continued employment",
                })}
              </p>
            </Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value={INFORMATION_ID.UNCHANGED_SALARY}>
            <Accordion.Trigger>
              {intl.formatMessage({
                defaultMessage: "Unchanged salary and benefits",
                id: "p5vdKp",
                description: "Heading for information about unchanged salary",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "Your sponsoring organization continues to pay your salary and provide your benefits. The host department typically reimburses these costs under the applicable arrangements.",
                  id: "K54HdF",
                  description:
                    "Description for information about unchanged salary",
                })}
              </p>
            </Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value={INFORMATION_ID.HOST_ORGANIZATION}>
            <Accordion.Trigger>
              {intl.formatMessage({
                defaultMessage:
                  "Host organization's business hours and vacation schedule",
                id: "o8jvMV",
                description: "Heading for information about host organization",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "Your working arrangements, including hours and vacation, will be coordinated with your host department.",
                  id: "0sAYOg",
                  description:
                    "Description for information about host organization",
                })}
              </p>
            </Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value={INFORMATION_ID.TIME_LIMITED}>
            <Accordion.Trigger>
              {intl.formatMessage({
                defaultMessage: "Time-limited assignments",
                id: "vkOc3d",
                description:
                  "Heading for information about time-limited assignments",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "Assignments generally last between one and three years, subject to applicable requirements and approvals.",
                  id: "DovAvl",
                  description:
                    "Description for information about time-limited assignments",
                })}
              </p>
            </Accordion.Content>
          </Accordion.Item>
          <Accordion.Item value={INFORMATION_ID.PRECONDITIONS}>
            <Accordion.Trigger>
              {intl.formatMessage({
                defaultMessage: "Preconditions for participation",
                id: "anA2d2",
                description: "Heading for information about preconditions",
              })}
            </Accordion.Trigger>
            <Accordion.Content>
              <p>
                {intl.formatMessage({
                  defaultMessage:
                    "To participate in a Build Canada Exchange assignment, you must also:",
                  id: "u+2Eun",
                  description:
                    "Description for information about preconditions",
                })}
              </p>
              <Ul>
                <li>
                  {intl.formatMessage({
                    defaultMessage:
                      "have been employed by the sponsoring organization for at least 6 months",
                    id: "X93qU6",
                    description:
                      "List item 1 for information about preconditions",
                  })}
                </li>
                <li>
                  {intl.formatMessage({
                    defaultMessage:
                      "have not participated in a Build Canada Exchange assignment in the last 2 years",
                    id: "oIrHie",
                    description:
                      "List item 2 for information about preconditions",
                  })}
                </li>
                <li>
                  {intl.formatMessage({
                    defaultMessage:
                      "meet the requirements of the position, such as experience, security clearance, and professional designations",
                    id: "BrOp7U",
                    description:
                      "List item 3 for information about preconditions",
                  })}
                </li>
                <li>
                  {intl.formatMessage({
                    defaultMessage:
                      "agree to follow all relevant codes of conduct of the host organization",
                    id: "Oz8SWY",
                    description:
                      "List item 4 for information about preconditions",
                  })}
                </li>
              </Ul>
            </Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
        <Heading rank="h2" color="secondary" icon={UserCircleIcon}>
          {intl.formatMessage({
            defaultMessage: "The mindset to make a difference",
            id: "gnKCrg",
            description: "Heading for mindset to make a difference",
          })}
        </Heading>
        <p className="mb-3">
          {intl.formatMessage({
            defaultMessage:
              "Bringing expertise into government means taking on complex challenges in a different kind of environment. It takes more than knowing your field. It takes curiosity, initiative, and a willingness to challenge assumptions, navigate ambiguity, and work with others to move things forward.",
            id: "cvBcEV",
            description: "Paragraph 1, mindset to make a difference",
          })}
        </p>
        <p className="mb-3 font-bold">
          {intl.formatMessage({
            defaultMessage: "The program may be a good fit if you:",
            id: "cbeQtI",
            description: "Paragraph 2, mindset to make a difference",
          })}
        </p>
        <Ul className="mb-3" space="md">
          <li>
            {intl.formatMessage({
              defaultMessage:
                "are comfortable navigating complex environments and working through ambiguity",
              id: "D1osFh",
              description: "List item 1, mindset to make a difference",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage:
                "build trusted relationships and collaborate effectively across teams and organizations",
              id: "R8wGxQ",
              description: "List item 2, mindset to make a difference",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage:
                "can translate complex ideas into practical solutions and move work forward",
              id: "OquJ3b",
              description: "List item 3, mindset to make a difference",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage:
                "exercise sound judgement, take initiative, and make decisions when the path forward isn't always clear",
              id: "gHCoBL",
              description: "List item 4, mindset to make a difference",
            })}
          </li>
          <li>
            {intl.formatMessage({
              defaultMessage:
                "are motivated to share your expertise, support others, and build capabilities that last beyond your own contribution",
              id: "jLXZtn",
              description: "List item 5, mindset to make a difference",
            })}
          </li>
        </Ul>
        <p className="mb-6">
          {intl.formatMessage({
            defaultMessage:
              "If you have the experience, expertise, and an eligible sponsoring organization willing to support your participation, we invite you to express your interest in future fellow opportunities.",
            id: "HAhEOJ",
            description: "Paragraph 3, mindset to make a difference",
          })}
        </p>
        <Heading
          rank="h2"
          icon={CodeBracketSquareIcon}
          color="primary"
          className="mb-6"
        >
          {intl.formatMessage({
            defaultMessage: "Put your experience to work",
            id: "pgg7Mo",
            description:
              "Title for information about how to put your experience to work",
          })}
        </Heading>
        <div className="grid gap-12 xs:gap-18 sm:grid-cols-2">
          <CardFlat
            color="secondary"
            title={intl.formatMessage({
              defaultMessage: "Job opportunities in digital government",
              id: "K496oy",
              description: "Title for job opportunities in digital government",
            })}
            links={[
              {
                href: paths.jobs(),
                mode: "solid",
                label: intl.formatMessage(navigationMessages.browseJobs),
              },
            ]}
          >
            <p className="mb-6">
              {intl.formatMessage({
                defaultMessage:
                  "The Prime Minister's Innovation Fellows Program isn't the only way to bring your skills and experience to the Government of Canada.",
                id: "TFHxWt",
                description:
                  "Paragraph 1, job opportunities in digital government",
              })}
            </p>
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "If you're interested in other opportunities in the federal public service, browse jobs on GC Digital Talent.",
                id: "tYeGcT",
                description:
                  "Paragraph 2, job opportunities in digital government",
              })}
            </p>
          </CardFlat>
          <CardFlat
            color="primary"
            title={intl.formatMessage({
              defaultMessage: "Express your interest in becoming a fellow",
              id: "GCD8th",
              description:
                "Paragraph 2, job opportunities in digital government",
            })}
            links={[
              {
                href:
                  locale === "en"
                    ? "https://forms-formulaires.alpha.canada.ca/en/id/cmwuxp7jy005j01x39wnpoqae"
                    : "https://forms-formulaires.alpha.canada.ca/fr/id/cmwuxp7jy005j01x39wnpoqae",
                mode: "solid",
                external: true,
                label: intl.formatMessage({
                  defaultMessage: "Express your interest",
                  id: "HpHCZp",
                  description:
                    "Link label to express your interest in a fellowship",
                }),
              },
            ]}
          >
            <p className="mb-6">
              {intl.formatMessage({
                defaultMessage:
                  "Submit a short expression of interest to tell us about your experience, expertise, and areas of interest.",
                id: "lmY9QT",
                description:
                  "Paragraph 1, express your interest in a fellowship",
              })}
            </p>
            <p>
              {intl.formatMessage({
                defaultMessage:
                  "Your submission will be reviewed and help build a pipeline of expertise that the Government of Canada can draw on as future opportunities emerge. If your expertise aligns with an opportunity, we may contact you to discuss next steps.",
                id: "3kvhI3",
                description:
                  "Paragraph 2, express your interest in a fellowship",
              })}
            </p>
          </CardFlat>
        </div>
        <Notice.Root className="mt-6 mb-12">
          <Notice.Content>
            {intl.formatMessage({
              defaultMessage:
                "An expression of interest is not an application for a specific Government of Canada job and does not guarantee an interview, assignment, or employment offer.",
              id: "Pz7FpE",
              description: "Note for express your interest in a fellowship",
            })}
          </Notice.Content>
        </Notice.Root>
      </Container>
    </>
  );
};

Component.displayName = "PrimeMinistersInnovationFellowsProgramPage";

export default Component;
