import './Disclaimer.css'

type DisclaimerProps = {
  onBack: () => void
}

function Disclaimer({ onBack }: DisclaimerProps) {
  return (
    <main className="disclaimer-page">
      <div className="disclaimer-container">
        <button className="disclaimer-back" onClick={onBack}>
          ← Back to Ushirikiano Hub
        </button>

        <div className="disclaimer-heading">
          <span className="disclaimer-eyebrow">PLATFORM INFORMATION</span>
          <h1>Platform Disclaimer and Terms of Use</h1>
          <p>Last updated: 3 December 2026</p>
        </div>

        <section>
          <h2>1. About Ushirikiano Hub</h2>
          <p>
            Ushirikiano Hub is a digital platform that helps organisations,
            businesses, community groups and development partners discover
            opportunities, share information and connect around potential
            partnerships.
          </p>
          <p>
            The platform provides access to information and tools for
            collaboration. Unless expressly stated otherwise, Ushirikiano Hub
            does not represent, act on behalf of, or endorse organisations
            whose information or opportunities appear on the platform.
          </p>
        </section>

        <section>
          <h2>2. Informational Purpose and Accuracy</h2>
          <p>
            Information published on Ushirikiano Hub is provided for general
            informational purposes. This may include funding opportunities,
            tenders, training programmes, events, reports, organisation
            profiles and other resources.
          </p>
          <p>
            We make reasonable efforts to provide clear and useful information.
            However, we cannot guarantee that every listing is complete,
            accurate, current or available at all times. Details may change
            after publication, including eligibility requirements, application
            deadlines, funding amounts and programme conditions.
          </p>
        </section>

        <section>
          <h2>3. Independent Verification</h2>
          <p>
            Users are responsible for checking important information directly
            with the original organisation or source before taking action.
            This includes confirming deadlines, eligibility, application
            procedures, contact details and any financial or legal commitments.
          </p>
          <p>
            A listing or profile appearing on the platform does not, by itself,
            mean that Ushirikiano Hub has independently verified every claim
            made in it.
          </p>
        </section>

        <section>
          <h2>4. Third-Party Opportunities and External Links</h2>
          <p>
            Some listings and resources link to websites or services operated
            by third parties. Ushirikiano Hub does not control those websites
            and is not responsible for their content, availability, privacy
            practices, application processes or decisions.
          </p>
          <p>
            Users should review the terms and privacy policies of external
            websites before submitting information or making payments.
            Ushirikiano Hub does not guarantee that an opportunity will result
            in funding, employment, procurement awards or a partnership.
          </p>
        </section>

        <section>
          <h2>5. User Submissions and Responsibilities</h2>
          <p>
            Users are responsible for ensuring that information, documents,
            opportunities and other materials they submit are accurate,
            lawful and submitted with the necessary authority.
          </p>
          <p>
            You must not upload misleading, fraudulent, unlawful, defamatory
            or unauthorised material. You must not impersonate another person
            or organisation, misuse another party's intellectual property,
            or submit information that you do not have permission to share.
          </p>
          <p>
            By submitting content, you authorise Ushirikiano Hub to review,
            store and display that content as necessary to operate the
            platform, subject to applicable privacy requirements and any
            choices made available to you.
          </p>
        </section>

        <section>
          <h2>6. Organisation Verification</h2>
          <p>
            Organisations may be asked to provide supporting information or
            documents when requesting verification or access to an existing
            organisation profile. Submission of documents does not guarantee
            approval or verification.
          </p>
          <p>
            Ushirikiano Hub may request additional information, decline an
            application, suspend a verification status or request updated
            evidence where reasonably necessary. A verification status
            reflects the checks carried out by the platform and should not
            be treated as a guarantee of an organisation's performance,
            financial position or conduct.
          </p>
        </section>

        <section>
          <h2>7. Acceptable Use</h2>
          <p>
            Users agree not to interfere with the operation or security of
            Ushirikiano Hub, attempt unauthorised access, distribute malicious
            software, misuse personal information, or use the platform for
            fraudulent or unlawful activities.
          </p>
          <p>
            We may restrict or suspend access where we reasonably believe
            these terms have been breached or where action is needed to
            protect users and the platform.
          </p>
        </section>

        <section>
          <h2>8. Intellectual Property</h2>
          <p>
            The Ushirikiano Hub name, branding, platform design and original
            platform materials are protected by applicable intellectual
            property laws. Users retain rights to content they own, subject
            to the permissions needed for its submission and display on the
            platform.
          </p>
          <p>
            Users must respect the intellectual property rights of other
            organisations and content owners.
          </p>
        </section>

        <section>
          <h2>9. Privacy and Submitted Documents</h2>
          <p>
            Personal information and documents submitted through the platform
            should be handled in accordance with the Ushirikiano Hub Privacy
            Policy and applicable data protection laws, including Kenya's
            Data Protection Act, 2019, where applicable.
          </p>
          <p>
            Users should only submit personal information or organisational
            documents they are authorised to share. Our Privacy Policy should
            explain what information is collected, why it is collected, who
            can access it, how long it is retained and how users can exercise
            their data protection rights.
          </p>
        </section>

        <section>
          <h2>10. Platform Availability</h2>
          <p>
            We aim to keep Ushirikiano Hub available and functional. However,
            access may occasionally be interrupted for maintenance, updates,
            technical issues or circumstances beyond our reasonable control.
            We do not guarantee uninterrupted or error-free operation.
          </p>
        </section>

        <section>
          <h2>11. Limitation of Responsibility</h2>
          <p>
            To the extent permitted by applicable law, Ushirikiano Hub is not
            responsible for losses arising from reliance on third-party
            information, expired or changed opportunities, external websites,
            user-submitted content, or agreements made directly between users
            and other organisations.
          </p>
          <p>
            Nothing in these terms excludes liability where such exclusion
            would be prohibited by law.
          </p>
        </section>

        <section>
          <h2>12. Changes to These Terms</h2>
          <p>
            We may update these terms as the platform develops or when
            operational or legal requirements change. The updated version
            will be published on this page with a revised date. Continued
            use of the platform after an update means that you acknowledge
            the updated terms.
          </p>
        </section>

        <section>
          <h2>13. Contact and Reporting</h2>
          <p>
            Users who identify inaccurate listings, suspicious activity,
            unauthorised content or other platform concerns should contact
            the Ushirikiano Hub team through the platform's available
            contact channels.
          </p>
        </section>

        <div className="disclaimer-notice">
          <strong>Important:</strong> This page is a platform terms and
          disclaimer draft. It should be reviewed by a qualified legal
          professional before being treated as the platform's final legal
          agreement.
        </div>

        <button className="disclaimer-back bottom-back" onClick={onBack}>
          ← Return to home
        </button>
      </div>
    </main>
  )
}

export default Disclaimer
