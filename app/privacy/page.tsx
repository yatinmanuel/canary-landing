import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, type LegalSection } from "@/components/legal-page";
import { pageMetadata, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: `How ${site.company} collects, uses and protects information across the Canary website, waitlist, devices and services.`,
  path: "/privacy",
});

/* Written to outlast launch: it covers the site and waitlist today and the
   devices, apps and vehicle data as they arrive, with US state, EU/UK, Canada
   and UAE rights already in, so expanding doesn't need a rewrite. Keep the
   provider list and retention section true to what's actually running. The
   research purpose is deliberately broad ("vehicle technologies") so it covers
   future work, including automated driving, without naming it; keep it true.
   Research use of identifiable data is a condition of service (owner's call,
   2026-12-06), agreed at checkout before payment; revisit as state thresholds hit. Not
   legal advice; have counsel review before relying on it. */

const email = <a href={`mailto:${site.email}`}>{site.email}</a>;
const terms = <Link href="/terms">Terms of Use</Link>;
const b = (t: string) => <strong className="font-medium text-foreground">{t}</strong>;

const sections: LegalSection[] = [
  {
    id: "summary",
    title: "The short version",
    body: (
      <ul>
        <li>
          We collect what we need to run Canary. We also use vehicle data, including trips
          and location, for our own research into new products, services and vehicle
          technologies; this is part of using Canary.
        </li>
        <li>
          Information that identifies you or your vehicle never leaves Canary except to our
          own service providers and as the law requires. We don’t sell it, and we don’t use
          it for targeted advertising.
        </li>
        <li>
          Vehicle data belongs to the owner or business whose vehicles it comes from. We use
          it to provide the service to them, and for the research described in this policy.
        </li>
        <li>We don’t use advertising cookies or trackers.</li>
        <li>You can ask to see, correct, export or delete your information at {email}.</li>
      </ul>
    ),
  },
  {
    id: "scope",
    title: "Who we are and what this covers",
    body: (
      <>
        <p>
          {site.company} (“Canary,” “we,” “us”) makes vehicle telemetry devices and software.
          This policy covers information we handle through our website, waitlist, emails,
          preview programs, and, as they become available, our devices, apps, dashboards and
          subscriptions (together, the “Services”).
        </p>
        <p>
          {b("Two roles.")} For our website, waitlist, marketing and customer accounts, we
          decide how information is used (we are the “controller” or “business”). For vehicle
          and driver data that a fleet or owner collects with Canary, that customer decides
          how it’s used to run their fleet, and we process it on their behalf for that (we are their “processor” or
          “service provider”). If you drive a vehicle that uses Canary, the fleet or owner’s
          own privacy notice explains their practices, and they are the right first contact
          for your requests.
        </p>
        <p>
          {b("Research.")} When we use vehicle data for our own research and development,
          we decide how it is used, so for that purpose we are a controller (or
          “business”), not the customer’s processor. Business customers agree to this in
          their order form, and must tell their drivers about it. This policy describes how
          we handle data for research.
        </p>
        <p>
          {b("Individual owners.")} If you use Canary on your own vehicle as an individual,
          not for a business, we are the controller for your account and vehicle data, and
          this policy describes how we handle it.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "Information we collect",
    body: (
      <>
        <p>{b("Information you give us")}</p>
        <ul>
          <li>
            {b("Waitlist and newsletter.")} Email address, organization, fleet size, your
            answers about your fleet (including anything you type in), and whether you asked for and confirmed the
            Canary Newsletter.
          </li>
          <li>
            {b("Messages.")} Your name, email address and whatever you include when you email
            us, book a call or ask for support.
          </li>
          <li>
            {b("Accounts.")} Name, work email, phone number, organization, role, sign-in
            details and settings, and the people you invite.
          </li>
          <li>
            {b("Billing.")} Billing contact and address, plan and transaction history. Card
            details go directly to our payment processor; we don’t store full card numbers.
          </li>
          <li>
            {b("Vehicles.")} Details you enter about vehicles, such as make, model, year,
            VIN, plate, nickname and installation notes.
          </li>
        </ul>
        <p>{b("Information from Canary devices (when you use the Services)")}</p>
        <ul>
          <li>
            {b("Location.")} Precise GPS location, heading and speed, and trip routes and
            times.
          </li>
          <li>
            {b("Driving and vehicle signals.")} Data from the vehicle’s network and the
            device’s motion sensors, such as engine speed, throttle, braking, steering, gear,
            acceleration and g-force, and the events Canary detects from them (for example
            launches, hard braking, slides or impacts).
          </li>
          <li>
            {b("Device and connectivity data.")} Device identifiers and serial numbers,
            firmware versions, power and battery state, signal strength, cellular network and
            diagnostic logs.
          </li>
          <li>
            {b("Drivers and users.")} Details a customer enters about the people who use
            their account or drive their vehicles, such as names and contact details.
          </li>
          <li>
            {b("Vehicle commands.")} Every command sent to a vehicle, such as blocking engine
            start or stopping the engine: who sent it, when, the vehicle’s reported state and
            location at the time, and the result.
          </li>
        </ul>
        <p>{b("Information collected automatically")}</p>
        <ul>
          <li>
            {b("Server logs.")} IP address, browser and device type, pages requested,
            referring page and timestamps, recorded by our hosting providers to deliver and
            secure the Services.
          </li>
          <li>
            {b("App usage.")} How the apps and dashboards are used and how they perform, such
            as crash reports and features opened.
          </li>
          <li>
            {b("Email delivery.")} Whether our emails were delivered, bounced or marked as
            spam, so we can keep our lists healthy. We don’t currently track whether emails
            are opened or links clicked; if we start, we’ll say so here first.
          </li>
          <li>
            {b("Analytics.")} Where we use analytics on the website, we use cookieless
            analytics that count page views and clicks without storing anything on your
            device, recording your screen or keystrokes, or keeping your IP address.
          </li>
          <li>
            {b("Preferences.")} Your light or dark theme choice, stored in your browser’s
            local storage. It never leaves your device.
          </li>
          <li>
            {b("Maps.")} Maps on our website load their images directly from OpenFreeMap and
            OpenStreetMap, which receive your IP address and browser details in order to send
            them. The routes shown are demonstrations, not your location.
          </li>
        </ul>
        <p>{b("Information from others")}</p>
        <ul>
          <li>
            Customers who add you as a user, driver or contact; installers who fit devices;
            and service providers that help us verify payments and prevent fraud.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use information",
    body: (
      <ul>
        <li>To provide the Services: show trips, detect events, send alerts, carry out vehicle commands and keep devices running.</li>
        <li>To run the waitlist, decide who to bring on first and contact you about early access.</li>
        <li>To send Canary updates, and the Canary Newsletter if you confirmed it.</li>
        <li>To provide support and talk to you about your account.</li>
        <li>To bill, collect payments and keep financial records.</li>
        <li>
          To secure the Services, prevent fraud and abuse, and investigate misuse, including
          unlawful tracking.
        </li>
        <li>
          To improve and develop the Services, including how vehicles are decoded and events
          are detected, and to train the models behind vehicle health monitoring. Model
          training uses de-identified data only (see below), applies to every account and
          can’t be turned off.
        </li>
        <li>
          To research and develop new products, services and vehicle technologies. We use
          de-identified data (see below) for this for every account. We also use data that
          identifies you or a vehicle, such as full trips, for research inside Canary; this
          is part of using Canary, as described below. It never leaves Canary.
        </li>
        <li>To meet legal obligations and enforce our {terms}.</li>
      </ul>
    ),
  },
  {
    id: "legal-bases",
    title: "Legal bases (EEA, UK and similar laws)",
    body: (
      <>
        <p>
          Canary devices and subscriptions aren’t offered in the EEA or UK yet, so today
          this applies to our website, waitlist and emails. Where these laws apply, we rely
          on:
        </p>
        <ul>
          <li>{b("Contract")}: to provide the Services you or your organization signed up for.</li>
          <li>
            {b("Legitimate interests")}: to run and secure the Services, follow up with
            waitlist signups, improve our products and keep business records, balanced
            against your rights.
          </li>
          <li>{b("Consent")}: for the Canary Newsletter and anything else we ask consent for. You can withdraw it at any time.</li>
          <li>{b("Legal obligation")}: for tax, accounting and lawful requests.</li>
        </ul>
      </>
    ),
  },
  {
    id: "sharing",
    title: "How we share information",
    body: (
      <>
        <p>We share personal information only as follows:</p>
        <ul>
          <li>
            {b("Service providers")} who work for us under contracts that require them to
            protect it and use it only for us. Today these include website hosting (Vercel),
            DNS and network security (Cloudflare), email delivery and contact management
            (Resend), cookieless analytics where enabled (PostHog), and map images
            (OpenFreeMap and OpenStreetMap). As the Services launch, they will also
            include cloud hosting, cellular connectivity for devices (such as Onomondo), app
            notifications (Apple and Google), payments (Stripe), AI tools that help us decode
            vehicle data formats (such as Anthropic), and support tools. We will keep this
            list current.
          </li>
          <li>
            {b("Your organization.")} Vehicle, trip and event data is visible to the customer
            that owns the account and the users they authorize.
          </li>
          <li>{b("At your direction")}, such as integrations you connect.</li>
          <li>
            {b("Legal and safety.")} When required by law or valid legal process, or to
            protect the rights, property or safety of Canary, our customers or others. We
            review requests for vehicle data carefully and push back on ones that are overly
            broad.
          </li>
          <li>
            {b("Business transfers.")} In a merger, acquisition, financing or sale of assets,
            under this policy’s protections.
          </li>
          <li>
          {b("Aggregate statistics")} with insurers, automakers, researchers and other
          partners, for example how often a vehicle model brakes hard per 100 miles in a
          region. These are totals and averages across many vehicles, never records about
          a single vehicle or trip, and can’t be used to make decisions about you, such as
          your insurance price.
        </li>
        </ul>
        <p>
          {b("How we de-identify.")} We remove names, contact details, VINs, plates,
          device IDs and all dates and times. For location, we either generalize it to an
          area or road type, or cut trips into short road segments: we remove the start and
          end of every trip, so homes, workplaces and other places you stop never appear,
          give each segment a random label so segments can’t be joined back into a journey,
          and keep no record linking them to a vehicle or account. Outside Canary we share only aggregate statistics, each drawn
          from enough vehicles that no single vehicle or person can be picked out. We keep
          de-identified data in that form and don’t try to re-identify it. Anyone we share
          statistics with must agree in writing not to try to identify any person or
          vehicle from them.
        </p>
        <p>
          We do not sell personal information, “share” it for cross-context behavioral
          advertising, or sell, rent or disclose location data that identifies anyone.
        </p>
      </>
    ),
  },
  {
    id: "location",
    title: "Location and other sensitive information",
    body: (
      <p>
        Precise location is sensitive. We use it to provide the Services, to keep them
        secure, to meet legal obligations, and for research and development of new
        products, services and vehicle technologies. We never use it to infer
        characteristics about people, and identifiable location data never leaves Canary.
        Research use is a condition of using Canary. We explain it and ask you to agree
        before you pay when you order a device and subscription, and business customers
        agree in their order form. If someone else ordered your device, the app asks you
        before location turns on. You can stop all collection by turning off
        location or removing the device. If the law where you live gives you the right to
        limit how your precise location is used, email {email} and we will limit it to
        providing the Services, without charging you more or giving you a worse service. We don’t collect government ID numbers, biometric data,
        audio or video from vehicles. If we ever want to use sensitive information for a new
        purpose, we will ask first where the law requires it.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and tracking",
    body: (
      <p>
        We don’t use advertising cookies, cross-site trackers or tracking pixels for ads.
        The website stores only your theme preference locally, and our analytics are
        cookieless. We honor Global Privacy Control and Do Not Track signals as a request to
        opt out of any sale or sharing, which we don’t do anyway. If we ever add cookies
        that need consent, we will ask first where the law requires it and update this
        policy.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep information",
    body: (
      <>
        <p>We keep information only as long as we need it:</p>
        <ul>
          <li>{b("Waitlist")}: until Canary opens to you, you leave the list, or we close the waitlist.</li>
          <li>{b("Newsletter")}: until you unsubscribe.</li>
          <li>{b("Messages")}: as long as useful for the conversation they belong to.</li>
          <li>
            {b("Vehicle data")}: for the periods set by the customer’s plan and settings,
            then deleted or de-identified, unless the customer or the law needs it kept
            longer, such as for an open investigation or legal hold. Identifiable copies we
            use for research are deleted when the account ends or the data is deleted, and
            de-identified data and models built from it may be kept.
          </li>
          <li>{b("Account and billing records")}: for the life of the account, then as long as tax and accounting laws require.</li>
          <li>{b("Server logs")}: for a limited period set by our hosting providers.</li>
        </ul>
        <p>You can ask us to delete information sooner, subject to legal exceptions.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        We protect information with measures suited to its sensitivity. Today that includes
        encryption in transit and limited access to our systems. As devices and apps launch,
        it is designed to include hardware security on devices, signed firmware updates, a
        record of every vehicle command, and two-person approval for the most sensitive
        operations. No system is perfectly secure, so we can’t guarantee security. If a breach affects your personal
        information, we will notify you and regulators as the law requires.
      </p>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    body: (
      <p>
        Canary is based in the United States, and our providers may process information in
        the US and other countries. When we transfer personal information from the EEA, UK,
        Switzerland or other places with transfer rules, we use safeguards the law
        recognizes, such as the European Commission’s Standard Contractual Clauses and the UK
        addendum. Where customers need it, we may offer regional data storage.
      </p>
    ),
  },
  {
    id: "rights",
    title: "Your rights and choices",
    body: (
      <>
        <p>
          Depending on where you live, you may have the right to access, correct, delete or
          get a portable copy of your personal information; to object to or restrict certain
          processing; to withdraw consent; and to opt out of sale, sharing, targeted
          advertising and profiling with significant effects (we don’t do these).
        </p>
        <p>
          {b("How to ask.")} Email {email} from the address we have on file, or have an
          authorized agent contact us with your written permission. We will verify your
          request before acting on it and respond within the time the law allows (usually 30
          to 45 days). We won’t treat you differently for exercising your rights.
        </p>
        <p>
          {b("Appeals.")} If we decline your request, you can appeal by emailing us at {site.email}, and we will respond within 60 days (or sooner where the law requires).
          If you’re still unhappy, you can contact your state attorney general or
          local data protection authority.
        </p>
        <p>
          {b("Drivers and renters.")} If your information is in Canary because a fleet or
          owner uses it, contact them about how they use it, and we will help them respond.
          For our own research use of your information, contact us at {email} and we will
          handle your request directly.
        </p>
        <p>
          {b("Emails.")} Use the unsubscribe link in any marketing email. You’ll still get
          service emails while you have an account.
        </p>
      </>
    ),
  },
  {
    id: "us-states",
    title: "Notice for US state residents",
    body: (
      <>
        <p>
          This section supplements the rest of the policy for residents of California,
          Virginia, Colorado, Connecticut, Utah, Texas, Oregon and other states with
          comprehensive privacy laws.
        </p>
        <p>In the last 12 months we have collected, or when the Services launch will collect:</p>
        <ul>
          <li>{b("Identifiers")}: name, email, phone, IP address, account and device IDs.</li>
          <li>{b("Commercial information")}: plans, purchases and billing history.</li>
          <li>{b("Internet activity")}: site and app usage, server logs and email delivery status.</li>
          <li>{b("Geolocation")}: precise vehicle location, when the Services are used.</li>
          <li>{b("Professional information")}: organization, role and fleet details.</li>
          <li>{b("Sensitive information")}: precise geolocation and account sign-in details. We use precise geolocation to provide the Services and also for research and development, as described above. Where your state gives you the right to limit this use, email {email}.</li>
        </ul>
        <p>
          We collect these from you, your organization, Canary devices and our service
          providers, for the purposes in “How we use information,” and disclose them only
          to the recipients in “How we share information.” We have not sold or shared
          personal information for cross-context behavioral advertising, including that of
          anyone under 16, and we keep it for the periods in “How long we keep information.”
        </p>
      </>
    ),
  },
  {
    id: "other-regions",
    title: "EEA, UK, Canada and UAE",
    body: (
      <p>
        Canary devices and subscriptions aren’t offered in the EEA or UK yet. If we launch
        there, research use of identifiable data will be optional, and we will update this
        policy first. If you are in the EEA or UK, you can complain to your local data
        protection authority, though we would like the chance to help first. If you are in Canada, our
        practices follow PIPEDA and applicable provincial law, and you can contact the
        Office of the Privacy Commissioner of Canada. If you are in the United Arab
        Emirates, we handle personal data in line with the UAE Personal Data Protection Law.
        When we operate in a region that requires a local representative or data
        protection officer, we will name them here.
      </p>
    ),
  },
  {
    id: "decisions",
    title: "Automated alerts",
    body: (
      <p>
        Canary detects events from vehicle signals using rules, and every alert shows the
        readings behind it so a person can check it. We don’t make decisions that have legal
        or similarly significant effects on individuals; customers decide what, if
        anything, to do about an alert. Vehicle commands are sent by people, never
        automatically.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        Accounts are for adults and businesses. The Services are not directed to children
        under 16, and we don’t knowingly collect their personal information directly from
        them. A customer may let a young driver use a monitored vehicle; that driving data
        belongs to the customer, who is responsible for any notice or consent. If you believe
        a child has given us information, contact us and we will delete it.
      </p>
    ),
  },
  {
    id: "links",
    title: "Other websites",
    body: (
      <p>
        Links to other websites and services are governed by their own privacy policies, not
        this one.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We will update this policy as Canary grows, and the date at the top shows the latest
        version. For material changes, we will give notice, such as by email or in the apps,
        before they take effect, and ask for consent where the law requires it.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions or requests about privacy go to {site.company} at {email}.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 6, 2026"
      intro={
        <p>
          This policy explains what information Canary collects across our website,
          waitlist, devices and services, how we use and protect it, and the choices you
          have.
        </p>
      }
      sections={sections}
    />
  );
}
