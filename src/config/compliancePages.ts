export type CompliancePageSlug =
  | 'dpdp-act'
  | 'privacy-policy'
  | 'maharera-disclosure'
  | 'terms-of-use'
  | 'grievance-redressal'
  | 'cookie-notice'
  | 'disclaimer';

export interface ComplianceTableRow {
  label: string;
  detail: string;
}

export interface ComplianceSection {
  number: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: ComplianceTableRow[];
}

export interface ComplianceDocument {
  slug: CompliancePageSlug;
  group: 'data-protection' | 'real-estate-governance';
  navLabel: string;
  title: string;
  statuteRef: string;
  effectiveDate: string;
  summary: string;
  sections: ComplianceSection[];
}

export const COMPLIANCE_CONTACT = {
  entityName: 'Jasuja Group',
  registeredAddress:
    'ICC TECH PARK-1, Shivaji Co operative Housing Society, Bhageerath, Gokhalenagar, Pune, Maharashtra 411016',
  grievanceOfficer: 'Sujit Kumbhar (Property Operations & Data Protection Officer)',
  grievanceEmail: 'jasujagroup@gmail.com',
  accountsComplianceEmail: 'jasujagroupacc1@gmail.com',
  officePhone: '+91 98220 41201',
  jurisdiction: 'Pune, Maharashtra, India',
} as const;

export const COMPLIANCE_DOCUMENTS: ComplianceDocument[] = [
  {
    slug: 'dpdp-act',
    group: 'data-protection',
    navLabel: 'DPDP Act 2023 Compliance',
    title: 'Digital Personal Data Protection (DPDP) Act, 2023 Notice',
    statuteRef: 'Digital Personal Data Protection Act, 2023 (Act No. 22 of 2023)',
    effectiveDate: 'Updated December 2026',
    summary:
      'Jasuja Group acts as a Data Fiduciary under India’s Digital Personal Data Protection Act, 2023. This notice explains how digital personal data of residential tenants, commercial shopkeepers, property applicants, and visitors is collected, processed, protected, and erased in compliance with Indian law.',
    sections: [
      {
        number: '01.',
        heading: 'Data Fiduciary Identity & Scope',
        paragraphs: [
          'This notice applies to all digital personal data processed through the Jasuja Group Property, Land & Asset Management Portal, as well as physical tenancy, KYC, and visitor parking logs digitized by authorized Jasuja Group personnel in Pune, Maharashtra.',
          'Jasuja Group processes personal data strictly for lawful, specified property administration purposes with free, specific, informed, unconditional, and unambiguous consent of the Data Principal, or for legitimate uses permitted under Section 7 of the DPDP Act, 2023.',
        ],
      },
      {
        number: '02.',
        heading: 'Categories of Personal Data & Purpose Limitation',
        paragraphs: [
          'We collect only the minimum personal information necessary to administer residential flats, commercial shops, utility billing, facility security, and statutory municipal compliance:',
        ],
        table: [
          {
            label: 'Identity & Contact Data',
            detail:
              'Full name, unit/shop allocation, mobile number, and email address used for lease execution, notices, and support ticket replies.',
          },
          {
            label: 'Lease & Financial Proof Records',
            detail:
              'Signed Leave & License or commercial lease PDFs, monthly rent schedules, UTR/NEFT/UPI transaction references, and uploaded payment receipt proofs.',
          },
          {
            label: 'Utility & Municipal Records',
            detail:
              'MSEDCL sub-meter readings, unit electricity consumption history, and Pune Municipal Corporation (PMC) property tax allocation records.',
          },
          {
            label: 'Premises Security & Visitor Parking',
            detail:
              'Visitor name, vehicle registration number, visitor parking bay code, and gate entry/exit timestamps maintained for building safety.',
          },
        ],
      },
      {
        number: '03.',
        heading: 'Rights of Data Principals (Sections 11 to 14)',
        paragraphs: [
          'Under the DPDP Act, 2023, every tenant, shopkeeper, visitor, or applicant whose personal data is processed by Jasuja Group holds the following enforceable rights:',
        ],
        bullets: [
          'Right to Access Information: Request a clear summary of your personal data being processed, the processing activities undertaken, and identities of any authorized processors or municipal bodies with whom data has been shared.',
          'Right to Correction & Erasure: Request correction of inaccurate or misleading records, completion of incomplete contact details, and erasure of personal data once your lease ends and statutory retention obligations expire.',
          'Right to Withdraw Consent: Withdraw consent for non-statutory portal communications at any time with the same ease with which consent was granted, without affecting lawfulness of prior processing.',
          'Right of Grievance Redressal: Lodge a formal privacy or data handling grievance directly with our designated Data Protection & Grievance Officer.',
          'Right to Nominate: Nominate another individual to exercise your DPDP Act rights in the event of death or incapacity.',
        ],
      },
      {
        number: '04.',
        heading: 'Security Safeguards, Retention & Breach Notification',
        paragraphs: [
          'Jasuja Group enforces role-based access control (Builder Super Admin, strictly property-scoped Property Managers, unit-scoped Tenants/Shopkeepers, and limited Operations Staff) so personal data is visible only to authorized personnel managing that specific property.',
          'Personal data is retained only for the duration of the active tenancy or ownership relationship plus statutory archiving periods mandated under the Indian Contract Act, Income Tax Act, and Maharashtra Stamp & Registration rules. In the unlikely event of a personal data breach, Jasuja Group will promptly notify affected Data Principals and the Data Protection Board of India in accordance with Section 8(6) of the DPDP Act, 2023.',
        ],
      },
      {
        number: '05.',
        heading: 'Exercising Your DPDP Rights & Escalation',
        paragraphs: [
          'To submit a Data Principal access, correction, erasure, consent withdrawal, or nomination request, email our Data Protection & Grievance Officer at jasujagroup@gmail.com with your unit number and registered contact details. If your grievance remains unresolved after exhausting our internal redressal timeline, you may escalate the complaint to the Data Protection Board of India.',
        ],
      },
    ],
  },
  {
    slug: 'privacy-policy',
    group: 'data-protection',
    navLabel: 'Privacy Policy',
    title: 'Privacy Policy',
    statuteRef: 'Information Technology Act, 2000 & IT (SPDI) Rules, 2011 · DPDP Act, 2023',
    effectiveDate: 'Updated December 2026',
    summary:
      'This Privacy Policy details how Jasuja Group collects, stores, uses, and safeguards personal information submitted through our public website and role-based property management portal.',
    sections: [
      {
        number: '01.',
        heading: 'Information We Collect',
        paragraphs: [
          'When you interact with the Jasuja Group website or sign into the Builder, Property Manager, Tenant/Shopkeeper, or Staff workspace, we process information directly provided by you or recorded by your assigned Property Manager during onboarding.',
          'This includes contact details (name, phone number, email), tenancy agreements, manual payment proof receipts (UPI/NEFT/RTGS/Cheque screenshots and reference numbers), service requests, support ticket conversations, and visitor vehicle logs.',
        ],
      },
      {
        number: '02.',
        heading: 'How We Use Personal Information',
        paragraphs: [
          'Jasuja Group does not sell, rent, or trade occupant or visitor personal data to third-party advertisers or data brokers. Personal information is used exclusively to:',
        ],
        bullets: [
          'Verify manual rent, electricity, and property tax payment submissions and issue accurate account updates.',
          'Provide access to signed Rent Agreement / Leave & License PDFs and unit-specific utility billing history.',
          'Respond to two-way Tenant and Shopkeeper support tickets, facility cleaning logs, and maintenance requests.',
          'Allocate permanent and visitor parking slots and maintain security gate logs across Jasuja Group properties in Pune.',
          'Comply with lawful obligations under Maharashtra real estate, taxation, and police tenant-verification rules.',
        ],
      },
      {
        number: '03.',
        heading: 'Data Sharing & Strict Property Scoping',
        paragraphs: [
          'Within the portal, Property Managers can access records strictly for the specific properties assigned to them (for example, Sujit Kumbhar for Jasuja Crest & Jasuja Plaza, and Kunal Pawar for Jasuja Courtyard). Tenants and shopkeepers can access only their own assigned unit, agreements, payment proofs, and support tickets.',
          'External disclosure occurs only when required by statutory authorities (such as Pune Municipal Corporation, MSEDCL, Sub-Registrar offices, MahaRERA, or law enforcement agencies pursuant to valid legal orders).',
        ],
      },
      {
        number: '04.',
        heading: 'Data Security & Children’s Data',
        paragraphs: [
          'We apply reasonable security practices and procedures commensurate with ISO/IEC 27001 principles, role-based authorization boundaries, and transport encryption. Our portal is intended strictly for adult property owners, authorized business representatives, and adult tenants; we do not knowingly collect personal data of individuals under 18 years of age without verifiable parental or guardian consent.',
        ],
      },
    ],
  },
  {
    slug: 'maharera-disclosure',
    group: 'real-estate-governance',
    navLabel: 'MahaRERA & Statutory Disclosures',
    title: 'MahaRERA & Real Estate Statutory Disclosures',
    statuteRef: 'Real Estate (Regulation and Development) Act, 2016 (RERA) · Maharashtra RERA Rules',
    effectiveDate: 'Updated December 2026',
    summary:
      'Mandatory statutory transparency disclosures for Jasuja Group residential, commercial, and mixed-use properties situated in Pune, Maharashtra.',
    sections: [
      {
        number: '01.',
        heading: 'MahaRERA Transparency & Verification',
        paragraphs: [
          'Jasuja Group is committed to transparent real estate governance in accordance with the Real Estate (Regulation and Development) Act, 2016 (RERA) and Maharashtra Real Estate Regulatory Authority (MahaRERA) regulations.',
          'Prospective buyers, lessees, and stakeholders are advised to verify official project registration details, sanctioned floor plans, commencement certificates, and quarterly progress filings directly on the official MahaRERA portal (maharera.maharashtra.gov.in) prior to executing any sale or allotment commitment.',
        ],
      },
      {
        number: '02.',
        heading: 'Carpet Area & Area Measurement Standards',
        paragraphs: [
          'In strict alignment with Section 2(k) of RERA 2016, every residential flat and commercial shop registered in the Jasuja Group portal explicitly distinguishes RERA Carpet Area (net usable floor area of an apartment/shop excluding external walls, common areas, and exclusive balconies) from Built-up Area and Balcony Area.',
          'All measurements are displayed uniformly in square feet (sq. ft.) across property profiles, floor breakdowns, and unit registrations.',
        ],
      },
      {
        number: '03.',
        heading: 'Pune Portfolio & Municipal Tax Compliance',
        paragraphs: [
          'Jasuja Group’s managed assets in Pune—including Jasuja Crest (Deccan Gymkhana), Jasuja Plaza (Kothrud), and Jasuja Courtyard (Baner)—maintain separated property tax assessment tracking under Pune Municipal Corporation (PMC) municipal account identifiers and MSEDCL electricity metering logs.',
        ],
        table: [
          {
            label: 'Jasuja Crest (Residential)',
            detail: 'Lane 7, Prabhat Road, Deccan Gymkhana, Pune 411004 · Managed by Sujit Kumbhar (MGR-001)',
          },
          {
            label: 'Jasuja Plaza (Mixed-Use)',
            detail: 'Paud Road, Near MIT Corner, Kothrud, Pune 411038 · Managed by Sujit Kumbhar (MGR-001)',
          },
          {
            label: 'Jasuja Courtyard (Commercial)',
            detail: 'Baner-Balewadi High Street Link, Baner, Pune 411045 · Managed by Kunal Pawar (MGR-002)',
          },
        ],
      },
      {
        number: '04.',
        heading: 'No Unsanctioned Solicitation',
        paragraphs: [
          'Nothing published on this website constitutes an advertisement, offer for sale, or binding allotment contract. All lease and sale transactions are governed solely by duly stamped and registered Leave & License Agreements or Agreements for Sale executed between the parties.',
        ],
      },
    ],
  },
  {
    slug: 'terms-of-use',
    group: 'real-estate-governance',
    navLabel: 'Terms & Conditions',
    title: 'Terms & Conditions of Portal Use',
    statuteRef: 'Indian Contract Act, 1872 · Information Technology Act, 2000',
    effectiveDate: 'Updated December 2026',
    summary:
      'Governing terms for accessing the Jasuja Group website, interactive 3D architectural showcase, and role-based property operations portal.',
    sections: [
      {
        number: '01.',
        heading: 'Acceptance & Authorized Role Access',
        paragraphs: [
          'By accessing or using the Jasuja Group platform, you agree to comply with these Terms & Conditions and all applicable laws of India. Portal access is strictly partitioned by assigned role: Builder Super Admin, Property Manager, Tenant / Shopkeeper, and Facility Operations Staff.',
          'Users must not attempt to access properties, units, financial ledgers, or personal documents outside their authorized operational scope.',
        ],
      },
      {
        number: '02.',
        heading: 'Manual Payment Proof Submissions & Verification',
        paragraphs: [
          'The Jasuja Group portal does not operate an automated payment gateway. Tenants and shopkeepers remit electricity, property tax, or lease dues directly via approved banking channels (UPI, NEFT/IMPS, RTGS, or Cheque) and upload payment proof receipts along with transaction reference IDs.',
          'Uploading a receipt places the bill in "Pending Verification" status. A due is deemed settled only after the assigned Property Manager or Builder Super Admin verifies bank settlement and marks the submission as Approved.',
        ],
      },
      {
        number: '03.',
        heading: 'Rent Agreements & Support Ticket Conduct',
        paragraphs: [
          'Digital copies of Rent Agreements uploaded to the portal are provided for convenience and reference; in case of any discrepancy, the physically executed and registered instrument prevails. Support tickets and service requests must contain accurate unit information and lawful communications.',
        ],
      },
      {
        number: '04.',
        heading: 'Intellectual Property & Governing Law',
        paragraphs: [
          'All Jasuja Group brand marks, architectural 3D models, UI layouts, and portal documentation remain the proprietary intellectual property of Jasuja Group. These Terms are governed by the laws of India, and any disputes arising out of portal usage shall be subject to the exclusive jurisdiction of competent courts in Pune, Maharashtra.',
        ],
      },
    ],
  },
  {
    slug: 'grievance-redressal',
    group: 'real-estate-governance',
    navLabel: 'Grievance Redressal Policy',
    title: 'Grievance Redressal & Escalation Policy',
    statuteRef: 'DPDP Act, 2023 (Section 13) · IT (Intermediary Guidelines) Rules, 2021',
    effectiveDate: 'Updated December 2026',
    summary:
      'Designated Grievance Officer contact details, structured response timelines, and escalation channels for privacy, billing, tenancy, and statutory complaints.',
    sections: [
      {
        number: '01.',
        heading: 'Designated Grievance & Data Protection Officer',
        paragraphs: [
          'In accordance with India’s Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023, Jasuja Group has designated the following officers to receive and resolve user, tenant, shopkeeper, and data-privacy grievances:',
        ],
        table: [
          {
            label: 'Primary Grievance & DPDP Officer',
            detail: 'Sujit Kumbhar (MGR-001) · Email: jasujagroup@gmail.com · Phone: +91 98220 41201',
          },
          {
            label: 'Commercial & Accounts Compliance Desk',
            detail: 'Kunal Pawar (MGR-002) · Email: jasujagroupacc1@gmail.com · Phone: +91 98220 41202',
          },
          {
            label: 'Registered Correspondence Office',
            detail:
              'Jasuja Group, ICC TECH PARK-1, Shivaji Co operative Housing Society, Bhageerath, Gokhalenagar, Pune, Maharashtra 411016',
          },
          {
            label: 'Working Hours',
            detail: 'Monday to Saturday, 10:00 AM to 6:30 PM IST (excluding Maharashtra public holidays)',
          },
        ],
      },
      {
        number: '02.',
        heading: 'Resolution Timelines & Service Levels',
        paragraphs: [
          'Every grievance submitted via email or through the authenticated Support Tickets workspace is logged with a unique tracking identifier and handled within the following statutory service levels:',
        ],
        bullets: [
          'Initial Acknowledgement: Within 24 to 48 business hours of receipt.',
          'Routine Billing, Parking & Facility Queries: Target resolution within 5 working days.',
          'DPDP Act Data Access, Correction, or Erasure Requests: Completed within 15 working days (and within the maximum period prescribed under applicable Indian rules).',
          'Executive Escalation: Unresolved matters may be escalated directly to the Builder Super Admin office (Vijay Jasuja) or, for personal data matters, to the Data Protection Board of India.',
        ],
      },
    ],
  },
  {
    slug: 'cookie-notice',
    group: 'data-protection',
    navLabel: 'Cookie & Storage Notice',
    title: 'Cookie & Local Browser Storage Notice',
    statuteRef: 'DPDP Act, 2023 · Transparency & Consent Guidelines',
    effectiveDate: 'Updated December 2026',
    summary:
      'Clear disclosure of how the Jasuja Group portal uses strictly essential browser storage and Progressive Web App (PWA) caching without third-party advertising trackers.',
    sections: [
      {
        number: '01.',
        heading: 'Strictly Essential Functional Storage Only',
        paragraphs: [
          'Jasuja Group respects visitor privacy by keeping the portal lightweight and free of invasive third-party advertising cookies, cross-site behavioral trackers, or programmatic marketing pixels.',
          'We use strictly necessary browser capabilities solely to deliver core application performance, offline resilience, and user preferences:',
        ],
        table: [
          {
            label: 'Progressive Web App (PWA) Cache',
            detail:
              'Caches static interface assets via Service Worker so installed Android, iOS, and desktop app instances launch reliably even on intermittent networks.',
          },
          {
            label: 'Accessibility & Motion Preferences',
            detail:
              'Reads your browser’s prefers-reduced-motion setting to automatically switch the 3D showcase into a calm static layout when reduced motion is enabled.',
          },
          {
            label: 'Active Session Interface State',
            detail:
              'Maintains in-memory role views, active property filters, and open compliance pages strictly during your active visit.',
          },
        ],
      },
      {
        number: '02.',
        heading: 'Managing Browser Preferences',
        paragraphs: [
          'You may clear cached site data or disable offline storage at any time through your browser settings. Because no non-essential advertising or analytics cookies are set, disabling third-party cookies will never restrict access to Jasuja Group property information or compliance documents.',
        ],
      },
    ],
  },
  {
    slug: 'disclaimer',
    group: 'real-estate-governance',
    navLabel: 'Legal Disclaimer',
    title: 'Website & 3D Architectural Showcase Disclaimer',
    statuteRef: 'RERA Visual Representation Standards · General Statutory Notice',
    effectiveDate: 'Updated December 2026',
    summary:
      'Important notice regarding the indicative nature of 3D architectural models, renderings, and portal information presented on the Jasuja Group website.',
    sections: [
      {
        number: '01.',
        heading: 'Indicative 3D Architectural Renderings',
        paragraphs: [
          'The interactive 3D buildings, floor cutaways, landscaping, surrounding Pune skyline silhouettes, vehicles, and streetscape features displayed on the Jasuja Group landing showcase and 3D explorer are artistic and architectural conceptual representations created to aid spatial visualization.',
          'Actual building elevations, finishes, parking bay layouts, common amenities, and surrounding developments are governed exclusively by sanctioned municipal plans and executed legal agreements.',
        ],
      },
      {
        number: '02.',
        heading: 'Accuracy of Portal Information',
        paragraphs: [
          'While Jasuja Group takes reasonable care to ensure that property manager assignments, unit carpet/built-up measurements, and statutory disclosures remain accurate and up to date, information on public pages is provided on an "as-is" informational basis and may be revised in response to municipal, RERA, or operational updates without prior notice.',
        ],
      },
      {
        number: '03.',
        heading: 'Independent Verification Advisory',
        paragraphs: [
          'Before relying on any property detail for financial, legal, or leasing decisions, visitors are encouraged to contact the assigned Jasuja Group Property Manager directly (Sujit Kumbhar at jasujagroup@gmail.com or Kunal Pawar at jasujagroupacc1@gmail.com) and inspect original title, sanctioned plan, and agreement documentation.',
        ],
      },
    ],
  },
];

export function getComplianceDocument(slug: CompliancePageSlug): ComplianceDocument {
  return COMPLIANCE_DOCUMENTS.find((doc) => doc.slug === slug) ?? COMPLIANCE_DOCUMENTS[0];
}
