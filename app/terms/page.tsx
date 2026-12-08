import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, type LegalSection } from "@/components/legal-page";
import { pageMetadata, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Use",
  description: `The terms for using Canary's website, waitlist, preview programs, devices and services, from ${site.company}.`,
  path: "/terms",
});

/* Written to outlast launch: it covers the site and waitlist today, and the
   devices, apps and subscriptions as they arrive, so the page doesn't need a
   rewrite when they do. A signed customer agreement or order form wins where it
   differs. Not legal advice; have counsel review before relying on it,
   especially the arbitration and vehicle-commands sections. Governing law is
   Virginia (owner's call, December 2026). The owner chose to offer a stop-engine
   command that can act while a vehicle is stopped in traffic, after being told
   the safety and liability risk; firmware must enforce the stationary checks
   the "commands" section describes before that wording is true. The research
   purpose in "data" is deliberately broad ("vehicle technologies") so it covers
   future work, including automated driving, without naming it; it must stay
   true and must not be narrowed elsewhere. Research use of identifiable data is
   a condition of using Canary (owner's call, 2026-12-06), legal at launch size
   in VA/DC/NY if shown clearly at checkout before payment (with a reminder in
   the app for users who didn't place the order); revisit state by state as
   privacy-law thresholds are reached. */

const email = <a href={`mailto:${site.email}`}>{site.email}</a>;
const privacy = <Link href="/privacy">Privacy Policy</Link>;
const b = (t: string) => <strong className="font-medium text-foreground">{t}</strong>;

const sections: LegalSection[] = [
  {
    id: "agreement",
    title: "The agreement",
    body: (
      <>
        <p>
          These terms are a legal agreement between you and {site.company} (“Canary,” “we,”
          “us”). They apply whenever you use any part of Canary: this website, the waitlist,
          any preview, pilot or beta program, and, as they become available, our devices,
          apps, dashboards, APIs and subscriptions (together, the “Services”). By using the
          Services, joining the waitlist or clicking to accept, you agree to these terms. If
          you don’t agree, don’t use the Services.
        </p>
        <p>
          If you use Canary for an organization, you agree on its behalf and confirm you have
          authority to bind it; “you” then means both you and that organization.
        </p>
        <p>
          Some parts of the Services may come with additional terms, such as a customer
          agreement, order form, pilot agreement or device warranty. Those are part of this
          agreement. If they conflict with these terms, the additional terms win for the part
          they cover.
        </p>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "Who can use Canary",
    body: (
      <p>
        You must be at least 18 and able to form a binding contract to hold an account.
        Canary is for individual owners, people and businesses who rent out vehicles, and
        businesses running vehicle fleets. People under 18 may drive a monitored vehicle,
        but the account holder is responsible for them and for any notice or consent their
        parent or guardian must give. You may not use the Services if you are barred from
        doing so under the laws of the United States or where you live, including sanctions
        and export laws. Canary devices and subscriptions aren’t offered in the European
        Economic Area or the United Kingdom yet.
      </p>
    ),
  },
  {
    id: "waitlist",
    title: "Waitlist",
    body: (
      <>
        <p>
          Joining the waitlist doesn’t create an account or a contract to supply anything,
          and it doesn’t guarantee access to Canary, a place in line, or any price. We decide
          who we bring on, in what order and when, and we may change or close the waitlist at
          any time. Any access we offer will be under its own terms.
        </p>
        <p>
          Please give accurate details, and only sign up yourself or an organization you’re
          allowed to represent.
        </p>
        <p>
          By joining, you agree that we can email you about early access and Canary updates,
          and contact you with questions about your fleet. We use what you tell us to plan
          Canary and decide who to bring on first, as described in our {privacy}. We send the
          Canary Newsletter only if you ask for it and confirm by email. Every waitlist email has a
          link to leave the waitlist, and you can also ask us at {email} to remove you.
        </p>
      </>
    ),
  },
  {
    id: "preview",
    title: "Pre-release products and previews",
    body: (
      <>
        <p>
          Canary is in private preview. Product descriptions, features, specifications,
          compatibility and prices on this site describe products under development and may
          change or never ship. Nothing on the site is an offer to sell or a promise of
          availability, pricing or performance.
        </p>
        <p>
          If you take part in a preview, pilot or beta, the features involved may be
          unfinished, may change or be withdrawn at any time, and are provided “as is” with no
          service levels or support commitments unless we agree otherwise in writing. Please
          keep anything we tell you about unreleased products confidential, and tell us about
          problems you find.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Accounts",
    body: (
      <p>
        If you create an account, give accurate information and keep it current. You are
        responsible for everything that happens under your account and for the people you
        invite to it, such as staff, drivers or installers. Keep your sign-in details secure,
        use the security features we offer, and tell us at {email} right away if you think
        your account has been compromised. We may refuse or reclaim account names and
        invitations where needed to protect the Services or others.
      </p>
    ),
  },
  {
    id: "devices",
    title: "Devices and installation",
    body: (
      <>
        <p>
          Canary devices connect to a vehicle’s electrical system and data network. Unless we
          tell you otherwise:
        </p>
        <ul>
          <li>
            {b("Installation.")} You can install a device yourself by following our
            instructions, or have any installer do it. Improper installation can damage a
            vehicle or the device, and you are responsible for installations you or your
            installer perform. Installing it yourself, or using an installer we didn’t pick,
            doesn’t by itself void any warranty we give.
          </li>
          <li>
            {b("Compatibility.")} We list vehicles we expect to work, but every vehicle,
            model year and configuration is different. We don’t guarantee that every signal
            or feature works on every vehicle.
          </li>
          <li>
            {b("Your vehicle, your call.")} Installing an aftermarket device may affect a
            manufacturer’s warranty, a lease, financing or insurance terms. Check those before
            you install. We are not responsible for those effects.
          </li>
          <li>
            {b("Software updates.")} Devices and apps receive software and firmware updates
            automatically, including security fixes and changes to how vehicle data is read.
            Don’t block or interfere with them.
          </li>
          <li>
            {b("Care and tampering.")} Don’t open, modify, reverse engineer or re-flash a
            device, resell access to it, or move it to a vehicle you aren’t authorized to
            monitor, except where the law gives you a right we can’t restrict. Report lost or
            stolen devices promptly.
          </li>
          <li>
            {b("Power.")} Devices draw a small amount of power from the vehicle, including
            when it is parked. A vehicle left unused for a long time, or with a weak battery,
            may not start. Disconnect the device or keep the battery charged if a vehicle will
            sit for weeks.
          </li>
          <li>
            {b("Ownership.")} You buy the device outright, and the Services that make it
            useful need an active subscription. Return rules and any warranty are set out in
            your order. Software on the device is licensed, not sold, and works only while
            your subscription is active.
          </li>
          <li>
            {b("Device lifecycle.")} Devices rely on cellular networks, vehicle interfaces
            and our cloud. Over time some may stop working or lose features, for example when
            a carrier retires a network. We will give reasonable notice before we end support
            for a device model.
          </li>
          <li>
            {b("Cellular service.")} Devices may use mobile networks run by third-party
            carriers. Coverage varies and may be interrupted or discontinued, including when
            networks are retired.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "commands",
    title: "Vehicle commands",
    body: (
      <>
        <p>
          Some devices let an account holder send commands to a vehicle. Commands available
          at launch are {b("block engine start")}, {b("stop engine")} and{" "}
          {b("clear fault codes")}. Commands change how a real vehicle behaves, so they come
          with extra rules.
        </p>
        <ul>
          <li>
            {b("Who can send them.")} Only account owners and the people they give command
            permission to. You must be the vehicle’s owner or have the owner’s authority, and
            you are responsible for every command sent from your account.
          </li>
          <li>
            {b("Block engine start")} stops the vehicle from being started the next time it
            is turned off, until the block is lifted. It doesn’t stop a vehicle that is
            already running.
          </li>
          <li>
            {b("Stop engine")} turns off a running engine. It is designed to act only when the
            vehicle reports that it is stationary, and to refuse if the vehicle is moving. A
            stationary vehicle may still be in traffic, at a junction or carrying people.
            Once stopped, it may not restart until the command is lifted, and power steering,
            brake assist and other systems may be reduced. You decide whether and when to use
            it, and you accept the risks of doing so.
          </li>
          <li>
            {b("Clear fault codes")} erases stored diagnostic codes and may reset emissions
            readiness monitors. It does not fix the cause. Don’t use it to hide a fault from a
            driver, buyer, renter, inspector or insurer.
          </li>
          <li>
            {b("Commands can be delayed or fail.")} They travel over cellular networks and
            depend on the vehicle and the device. A command may arrive late, act after
            conditions have changed, or not act at all. Check the vehicle’s status in the app
            before relying on a command having worked.
          </li>
          <li>
            {b("Use them lawfully and safely.")} Never send a command where it could put
            someone in danger, to harass or trap anyone, or to take possession of a vehicle
            unlawfully. Laws on disabling vehicles, repossession, starter-interrupt devices,
            rentals and employment vary by state, and you must follow them and your own
            agreements with drivers and renters.
          </li>
        </ul>
        <p>
          We keep a record of every command: who sent it, when, and what the vehicle reported.
          We may limit or turn off commands for an account or a vehicle if we reasonably
          believe they are being misused or are unsafe. To the fullest extent the law allows,
          we are not liable for the results of commands you or your users send, and you
          indemnify us for them as described below.
        </p>
      </>
    ),
  },
  {
    id: "fees",
    title: "Subscriptions, fees and payment",
    body: (
      <>
        <p>
          Paid Services are priced as shown at checkout or in your order. Unless your order
          says otherwise:
        </p>
        <ul>
          <li>
            {b("Automatic renewal.")} Subscriptions renew automatically for the same term,
            at the price then in effect, and we charge your payment method at each renewal
            until you cancel. We show the price, term and how to cancel before you subscribe,
            ask for your consent, and email you a confirmation.
          </li>
          <li>
            {b("Cancelling.")} You can cancel online in your account, in the same way you
            signed up, or by emailing {email}. Cancellation takes effect at the end of the
            current term, and you keep access until then. For annual plans and free trials
            that turn into paid plans, we remind you before you are charged.
          </li>
          <li>
            {b("Devices.")} Devices are a one-time purchase. Return and refund rules for
            devices are in your order.
          </li>
          <li>
            You authorize us and our payment processors to charge your payment method for
            fees, renewals and taxes. Fees are due in advance and are non-refundable except
            where your order, our refund policy or the law says otherwise.
          </li>
          <li>
            Prices exclude taxes, duties and similar charges, which you pay (other than taxes
            on our income).
          </li>
          <li>
            We may change prices for future terms with at least 30 days’ notice. If you
            don’t agree, cancel before the change takes effect.
          </li>
          <li>
            If a payment fails, we may retry it, and we may suspend paid features after
            notice until the balance is paid.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "data",
    title: "Vehicle data and your content",
    body: (
      <>
        <p>
          {b("Your data stays yours.")} As between you and us, you own the vehicle data,
          trip history, alerts, notes, files and other content your devices and accounts
          generate or you upload (“Customer Data”). You give us a worldwide license to host,
          copy, process, transmit and display Customer Data to provide, secure, support and
          improve the Services, to research and develop new products, services and vehicle
          technologies, to follow your instructions, and to meet legal obligations.{" "}
          {b("Research use is part of using Canary.")} We show it to you, and ask you to
          agree, before you pay when you order a device and subscription (individuals), or
          in your order form (businesses). It continues while
          you use the Services, except where the law where you live gives you a right to
          limit it. Data that identifies you or your vehicles stays within Canary whatever
          the purpose.
        </p>
        <p>
          {b("De-identified data and model training.")} We create aggregated or
          de-identified data from Customer Data that no longer identifies you, a vehicle or
          any person. We remove names, contact details, VINs, plates and device IDs, and
          all dates and times. We either generalize locations to an area or road type, or
          cut trips into short road segments with the start and end of every trip removed,
          each segment labelled at random so segments can’t be joined back into a journey,
          and keep no link back to a vehicle or account. We use this data to run, analyze and improve the Services and to
          develop new features, including training the models that learn what normal looks
          like for a vehicle so Canary can spot faults and wear early. This is part of how
          the Services work, so it applies to every account and can’t be turned off. We
          may also share or license aggregate statistics, drawn from many vehicles and never
          about a single vehicle or trip, with partners such as insurers, automakers and
          researchers. Data that identifies you or your vehicles never leaves Canary except
          to our own service providers and as the law requires. We will not attempt to
          re-identify de-identified data, and anyone we share statistics with must agree in
          writing not to try to identify any person or vehicle from them.
        </p>
        <p>
          {b("Service data.")} We own technical data about how the Services and devices
          operate, such as diagnostics, performance and error logs, and may use it for any
          lawful purpose consistent with our {privacy}.
        </p>
        <p>
          {b("Export and deletion.")} While your account is active, you can export your
          Customer Data in the formats the Services support. When your account ends, we will
          make it available for export for a reasonable period, then delete or de-identify
          it, including identifiable copies used for research, except where we must keep it
          by law or to resolve disputes. De-identified data, aggregate statistics, and models
          and other results already built from Customer Data remain ours after your account
          ends.
        </p>
        <p>
          How we handle personal information is described in our {privacy}. For business
          customers, where we process personal information on your behalf (such as your
          drivers’ trips), we act as your service provider or processor, and our data
          processing agreement forms part of your agreement with us. For individual owners,
          we handle your own data as described in the {privacy}.
        </p>
      </>
    ),
  },
  {
    id: "monitoring",
    title: "Monitoring vehicles lawfully",
    body: (
      <>
        <p>
          Canary records how and where vehicles are driven. Laws about location tracking,
          vehicle monitoring, employee monitoring and recording differ by place, and you are
          responsible for following them. In particular, you agree to:
        </p>
        <ul>
          <li>
            Only install devices on, and monitor, vehicles you own, lease or are otherwise
            legally authorized to monitor.
          </li>
          <li>
            Give drivers, renters, employees and anyone else whose use of a vehicle may be
            monitored any notice the law requires, and get any consent it requires, before
            monitoring starts. A clear notice in the vehicle and in your rental, employment or
            use agreements is a good start.
          </li>
          <li>
            Use vehicle data only for legitimate purposes, such as protecting your vehicles,
            managing your fleet and enforcing your own agreements, and never to stalk,
            harass, unlawfully discriminate against or covertly track anyone.
          </li>
          <li>
            {b("Renters.")} If you rent out vehicles, follow the laws on tracking rental
            vehicles, which in some states (such as California) limit when a rental company
            may access or use location data. Tell renters in your rental agreement that the
            vehicle is monitored and what you may do with the data. You may use Canary data in
            your own dealings with renters, but Canary doesn’t take part in or decide those
            disputes.
          </li>
          <li>
            {b("Employees.")} If employees drive monitored vehicles, give the notices your
            state requires. New York, New Jersey and Connecticut, for example, require written
            notice of electronic monitoring of employees or of tracking devices in their
            vehicles.
          </li>
          <li>
            {b("Tell drivers about Canary’s research use.")} Canary uses vehicle data,
            including trips, to research and develop new products, services and vehicle
            technologies, as its own purpose. Your notice to drivers and renters must say so.
            For example: “This vehicle has a Canary device that records its location and how
            it is driven. Canary uses this data to provide its service and for its own
            research into vehicle technologies, as described at{" "}
            {site.url.replace(/^https?:\/\//, "")}/privacy.”
          </li>
          <li>
            {b("Young drivers.")} If someone under 18 drives a monitored vehicle, you are
            responsible for monitoring them lawfully and for any notice or consent needed.
          </li>
          <li>
            Handle requests from your drivers and renters about their data, and pass to us
            any that need our help.
          </li>
        </ul>
        <p>
          We may suspend Services, without liability, if we reasonably believe they are being
          used to track someone unlawfully.
        </p>
      </>
    ),
  },
  {
    id: "limits",
    title: "What Canary is not",
    body: (
      <>
        <p>
          Canary reports what a vehicle’s sensors and data network say. It helps you know
          what happened, but it can’t prevent it. Specifically:
        </p>
        <ul>
          <li>
            {b("Not a safety or emergency system.")} Canary does not call emergency services,
            and it is not a substitute for a vehicle’s own safety systems, insurance, or
            police and medical help. In an emergency, call your local emergency number.
          </li>
          <li>
            {b("Not guaranteed to catch everything.")} Alerts depend on vehicle signals,
            sensor placement, power, GPS and cellular coverage. Events can be delayed, missed
            or misclassified, and readings such as speed, g-force, angles and locations are
            estimates.
          </li>
          <li>
            {b("Not a theft-recovery or guarantee service.")} Location and alerts may help you
            find a vehicle, but we don’t promise recovery or any outcome.
          </li>
          <li>
            {b("Not for use while driving.")} Don’t look at or interact with the apps while
            operating a vehicle.
          </li>
          <li>
            {b("Not a consumer report.")} Canary is not a consumer reporting agency, and its
            data is not a consumer report. Don’t use it as a factor in deciding someone’s
            eligibility for credit, insurance, employment or housing in a way that would make
            it one under the Fair Credit Reporting Act.
          </li>
          <li>
            {b("Not professional advice.")} What the Services show is information to help
            your decisions. You remain responsible for decisions you make about vehicles,
            drivers and customers.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>You agree not to, and not to let anyone else:</p>
        <ul>
          <li>break any law or anyone’s rights, including privacy and tracking laws;</li>
          <li>
            access the Services without authorization, probe, scan or test their security
            outside a program we run, or get around limits or access controls;
          </li>
          <li>
            disrupt or overload the Services, or scrape, crawl or harvest them at a volume
            that degrades them;
          </li>
          <li>
            copy, modify, decompile or reverse engineer the Services or devices, except where
            the law allows it despite this restriction;
          </li>
          <li>
            use the Services to build a competing product, or publish performance benchmarks
            without describing how you tested;
          </li>
          <li>upload malware or content that is unlawful, infringing or harmful;</li>
          <li>resell, sublicense or share the Services except as your plan allows;</li>
          <li>impersonate anyone or misrepresent your affiliation.</li>
        </ul>
        <p>
          Nothing in these terms stops you from posting honest reviews of Canary or
          discussing your experience with it.
        </p>
        <p>
          Found a security issue? Please report it to {email} and give us a reasonable chance
          to fix it before sharing it publicly. We won’t pursue good-faith research that
          follows this rule and doesn’t harm people, data or vehicles.
        </p>
      </>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services",
    body: (
      <p>
        The Services rely on, or let you connect, products from other companies, such as
        mobile carriers, map providers, app stores, payment processors and integrations you
        choose. Their terms and privacy policies apply to your use of them, and we aren’t
        responsible for them. If a third party stops providing something we rely on, we may
        change or remove the affected feature.
      </p>
    ),
  },
  {
    id: "ip",
    title: "Intellectual property",
    body: (
      <>
        <p>
          The Services, devices, software, website content, designs, and the Canary name and
          logo belong to {site.company} or its licensors and are protected by law. Subject to
          these terms, we give you a limited, non-exclusive, non-transferable, revocable right
          to use the Services for your internal purposes during your subscription. All other
          rights are reserved. You may share links to the site, but you may not copy, modify
          or reuse its content or our brand without our written permission.
        </p>
        <p>
          If you believe something on the Services infringes your copyright, email {email}{" "}
          with the work, where it appears, your contact details, a good-faith statement and
          your signature, and we will respond as the Digital Millennium Copyright Act
          requires. We may close accounts of repeat infringers.
        </p>
      </>
    ),
  },
  {
    id: "feedback",
    title: "Feedback",
    body: (
      <p>
        If you send ideas, suggestions or feedback, we may use them for any purpose without
        obligation to you. Please don’t send anything confidential unless we’ve agreed in
        writing to keep it so.
      </p>
    ),
  },
  {
    id: "communications",
    title: "Electronic communications",
    body: (
      <p>
        You agree to receive notices, agreements and other communications from us
        electronically, by email, in the apps or on the site, and that these satisfy any
        requirement that they be in writing. Service and account emails, such as security,
        billing and policy notices, are part of the Services and can’t be unsubscribed from
        while you have an account. Marketing emails always include an unsubscribe link.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Suspension and termination",
    body: (
      <>
        <p>
          You can stop using the Services at any time; paid plans end as described in your
          order. We may suspend or end your access, with notice where practical, if you
          breach these terms, don’t pay, create a security or legal risk, or if we stop
          offering the Services. If we discontinue a paid Service without cause, we will
          refund prepaid fees for the unused period.
        </p>
        <p>
          Sections that by their nature should continue after the agreement ends will
          continue, including those on fees owed, data, intellectual property, disclaimers,
          limitation of liability, indemnity and disputes.
        </p>
      </>
    ),
  },
  {
    id: "disclaimer",
    title: "Disclaimers",
    body: (
      <>
        <p className="font-medium text-foreground">
          Except as expressly stated in a written warranty or agreement from us, the Services
          and devices are provided “as is” and “as available.” To the fullest extent the law
          allows, we disclaim all warranties, express or implied, including merchantability,
          fitness for a particular purpose, title, non-infringement, accuracy and
          uninterrupted or error-free operation, and any warranties arising from course of
          dealing or usage of trade.
        </p>
        <p>
          If you buy a device as a consumer, you may have rights under consumer protection
          and warranty laws that can’t be waived, and nothing in these terms limits them.
          Some places don’t allow these exclusions, so some may not apply to you.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the fullest extent the law allows, neither Canary nor its affiliates, suppliers
          or licensors will be liable for any indirect, incidental, special, consequential,
          exemplary or punitive damages, or for lost profits, revenue, data, goodwill or
          vehicle use, or for damage or loss caused by drivers or third parties, even if
          advised they were possible.
        </p>
        <p>
          Our total liability for all claims relating to the Services is limited to the
          greater of the amounts you paid us for the Services in the 12 months before the
          event giving rise to the claim, or US$100.
        </p>
        <p>
          These limits apply to every theory of liability and even if a remedy fails of its
          essential purpose. They don’t limit liability that can’t be limited by law, such as
          for fraud, gross negligence or wilful misconduct, or for death or personal injury
          caused by our negligence.
        </p>
      </>
    ),
  },
  {
    id: "indemnity",
    title: "Indemnity",
    body: (
      <p>
        You will defend, indemnify and hold harmless Canary and its affiliates, officers,
        employees and agents from claims, damages, losses and costs (including reasonable
        legal fees) arising from your Customer Data, your breach of these terms or the law,
        your monitoring of vehicles or people, vehicle commands sent from your account, or
        installations you or your installers perform. We will tell you promptly about any claim and let you control the defense,
        but you may not settle a claim in a way that admits fault for us without our consent.
      </p>
    ),
  },
  {
    id: "disputes",
    title: "Disputes and arbitration",
    body: (
      <>
        <p>
          {b("Please read this section carefully. It affects how disputes are resolved and waives your right to a jury trial and to class actions.")}
        </p>
        <p>
          {b("Talk to us first.")} Before starting a claim, email {email} with your name,
          contact details, a description of the dispute and what you want. We will do the
          same if we have a claim against you. Both of us will try to resolve it informally,
          including by a call if either asks, within 60 days. Deadlines to bring claims pause
          during that time.
        </p>
        <p>
          {b("Binding individual arbitration.")} If we can’t resolve it, any dispute arising
          from these terms or the Services will be settled by binding arbitration rather than
          in court, under the Federal Arbitration Act. The American Arbitration Association
          (AAA) will administer it before a single arbitrator, under its Consumer Arbitration
          Rules if you use Canary as an individual, or its Commercial Arbitration Rules
          otherwise. The arbitrator decides all questions about the dispute, including whether
          it must be arbitrated, except as this section says a court decides.
        </p>
        <p>
          {b("Where and costs.")} For individuals, the hearing will be in the county where you
          live or by video, and we pay all AAA filing, administration and arbitrator fees above
          what you would pay to file in court, unless the arbitrator finds your claim
          frivolous. The arbitrator can award the same individual relief a court could.
        </p>
        <p>
          {b("No class actions or juries.")} Claims may be brought only individually, not as a
          plaintiff or class member in any class, collective or representative proceeding,
          and the arbitrator may not consolidate claims of more than one party. You and we
          waive any right to a jury trial.
        </p>
        <p>
          {b("Mass filings.")} If 25 or more similar claims are brought by or with the same
          lawyers or coordinated groups, they will be handled in batches of up to 25, and the
          AAA’s mass arbitration rules apply. Deadlines for claims waiting their turn are paused.
        </p>
        <p>
          {b("Exceptions.")} Either of us may bring an individual claim in small-claims court,
          or seek an injunction in court to stop infringement or misuse of intellectual
          property or the Services. A request for public injunctive relief, where the law
          doesn’t allow it to be waived, will be decided by a court after the individual
          claims are arbitrated.
        </p>
        <p>
          {b("Opting out.")} You can opt out of arbitration by emailing {email} within 30
          days of first accepting these terms, with your name, organization and a clear
          statement that you opt out. Opting out doesn’t affect anything else in these terms.
        </p>
        <p>
          {b("Changes to this section.")} If we change this section, we will give you at
          least 30 days’ notice, and you may reject the change by emailing us within that
          time; this version then continues to apply to you.
        </p>
        <p>
          If the class-action waiver is found unenforceable for a claim, that claim will
          proceed in court, not arbitration. Otherwise, if any part of this section is
          unenforceable, the rest still applies.
        </p>
      </>
    ),
  },
  {
    id: "law",
    title: "Governing law and venue",
    body: (
      <p>
        These terms are governed by the laws of the Commonwealth of Virginia and the United
        States, without regard to conflict-of-laws rules. The UN Convention on Contracts for
        the International Sale of Goods doesn’t apply. Any claim not subject to arbitration
        will be heard only in the state or federal courts located in Virginia, and both of us
        consent to their jurisdiction. If the law where you live gives you the right to bring
        claims there or under local law, these terms don’t take that right away.
      </p>
    ),
  },
  {
    id: "export",
    title: "Export and sanctions",
    body: (
      <p>
        The Services and devices may be subject to US and other export control and sanctions
        laws. You may not export, re-export or provide them to any sanctioned country, region
        or person, or use them for any prohibited purpose.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We may update these terms as Canary grows. The date at the top shows the latest
        version. For material changes, we will give reasonable notice, such as by email or in
        the apps, before they take effect. If you keep using the Services after that, you
        accept the changes; if you don’t agree, stop using the Services and cancel any paid
        plan. Changes won’t apply to disputes you have already notified us about.
      </p>
    ),
  },
  {
    id: "general",
    title: "General terms",
    body: (
      <ul>
        <li>
          {b("Entire agreement.")} These terms and any additional terms they mention are the
          whole agreement between us about the Services. Our {privacy} explains how we
          handle personal information.
        </li>
        <li>
          {b("Assignment.")} You may not transfer these terms without our written consent. We
          may transfer them in a merger, acquisition or sale of assets, or to an affiliate.
        </li>
        <li>
          {b("Force majeure.")} Neither of us is liable for delays or failures caused by events
          beyond reasonable control, such as natural disasters, outages of networks or
          providers, government action or labor disputes. This doesn’t excuse payment.
        </li>
        <li>
          {b("Severability and waiver.")} If any part is unenforceable, the rest stays in
          effect. Not enforcing a term isn’t a waiver of it.
        </li>
        <li>
          {b("Relationship.")} We are independent contractors. These terms create no
          partnership, employment or agency, and give no rights to third parties.
        </li>
        <li>
          {b("App stores.")} If you get our app from Apple’s App Store or Google Play, these
          terms are between you and Canary, not the store. The store has no obligation to
          support the app, and isn’t responsible for claims about it. Apple and its
          subsidiaries are third-party beneficiaries of these terms and may enforce them
          against you as they relate to the app.
        </li>
        <li>
          {b("California users.")} You can reach the Complaint Assistance Unit of the
          California Department of Consumer Affairs at 1625 North Market Blvd., Suite N 112,
          Sacramento, CA 95834, or (800) 952-5210.
        </li>
        <li>
          {b("Government users.")} The Services are commercial items, and government use is
          subject to these terms.
        </li>
        <li>
          {b("Headings")} are for convenience only. “Including” means “including without
          limitation.”
        </li>
      </ul>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions about these terms go to {site.company} at {email}.</p>,
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="December 6, 2026"
      intro={
        <p>
          These terms cover everything Canary offers: the website and waitlist today, and
          our devices, apps and subscriptions as they become available. They include a
          binding arbitration agreement and class-action waiver (see{" "}
          <a href="#disputes">Disputes and arbitration</a>).
        </p>
      }
      sections={sections}
    />
  );
}
