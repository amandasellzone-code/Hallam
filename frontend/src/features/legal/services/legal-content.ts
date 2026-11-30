export const PROFESSIONAL_TERMS_DEFAULT = `1. Acceptance of Terms. By creating an account, accessing, or using Hallam Station ("the Platform"), you agree to these Terms of Service. If you do not agree, you must not use the Platform.

2. Platform Role. Hallam Station is a digital reputation and visibility platform for car dealerships. Platform users act as Vehicle Promoters by completing structured dealership visibility evaluations designed to improve dealer credibility, visibility, and buyer confidence. Users must follow the review sequence shown in their account and may not skip an active evaluation.

3. Eligibility. You must be at least 18 years old, legally able to enter binding agreements, and permitted to use the Platform under the laws that apply to you.

4. Account Registration. You must provide accurate account information, keep your login credentials secure, and notify support immediately if you suspect unauthorized access. You are responsible for activity performed through your account.

5. Email Verification. New users must verify their email before login access is activated. The Platform may refuse or suspend access when email verification, security checks, or compliance checks are incomplete.

6. KYC Requirements. Users may view available sections and request deposits before KYC approval. However, users may not activate promoter campaigns, request promoter level changes, or request withdrawals until KYC has been submitted and approved.

7. Two-Factor Authentication. Withdrawals and sensitive account changes may require two-factor authentication or another approved verification method.

8. Promoter Campaign Model. Selecting Review starts the active promoter campaign and applies its listing value immediately. Hallam Station then prepares an evaluation draft, a five-star promoter quality score, and premium visibility target indicators. Selecting Complete Campaign finalizes the active campaign and credits the applicable value and net result. Acceptance of these Terms authorizes this two-step workflow without an additional confirmation prompt. A required balance must be cleared before the active campaign can be completed.

9. Promoter Levels and Limits. Promoter levels define account balance ranges, sequence length, daily reset limits, and net profit policy. Level changes remain controlled by Platform rules and account status. The Platform may adjust promoter rules for compliance, risk, or operational reasons.

10. Deposits. Deposits are manual. Users must submit accurate payment proof. Funds are credited only after finance review and approval. False or duplicate proofs may result in account restriction.

11. Withdrawals. Withdrawals require approved KYC, two-factor verification when enabled or required, valid payment details, and payout review. Processing time depends on the selected payout method and review status.

12. No Guaranteed Profit or External Publication. The Platform does not guarantee any profit, return, availability of promoter reviews, visibility outcome, buyer response, third-party ranking, publication on an external service, or approval of any transaction. Reputation coverage indicators describe the scope of the Hallam Station evaluation and do not by themselves represent publication by an unaffiliated third-party platform.

13. Prohibited Conduct. Fraud, money laundering, use of stolen funds, impersonation, account sharing, abuse of referrals, platform manipulation, or violation of applicable law is prohibited.

14. Suspension and Termination. The Platform may suspend or terminate accounts, hold transactions for review, or reject requests when fraud, compliance risk, policy violations, or security concerns are detected.

15. Privacy and Data Protection. Personal data is processed according to the Privacy Policy. KYC, transaction, device, and account-security data may be used for compliance, fraud prevention, service delivery, and account protection.

16. Intellectual Property. The Platform name, logos, software, content, workflows, design, and related materials are protected intellectual property. Users may not copy, reverse engineer, or misuse Platform assets.

17. Limitation of Liability. To the maximum extent permitted by law, the Platform is provided as is and as available. The Platform is not liable for indirect, incidental, special, consequential, or punitive damages.

18. Updates to Terms. These Terms may be updated from time to time. Material changes may be announced by email, in-app notification, or dashboard announcement. Continued use means acceptance of updated Terms.

19. Contact. For questions about these Terms, contact support through the Platform support channels.

Â© 2026 Hallam Station. All rights reserved.`;



export const PROFESSIONAL_PRIVACY_DEFAULT = `1. Overview. This Privacy Policy explains how Hallam Station ("the Platform") collects, uses, stores, protects, and shares information when you create an account or use Platform services.

2. Account Information. We collect username, email address, authentication data, account status, promoter level, profile image, notification preferences, and other information needed to operate your account.

3. KYC and Identity Information. For compliance and fraud prevention, we may collect legal name, date of birth, phone number, country, identity document images, proof of address, selfie or liveness data, and verification review status.

4. Transaction Information. We collect deposit requests, withdrawal requests, payment proof, wallet or payout details, promoter campaign activity, level change requests, balances, profits, and approval history.

5. Security Information. We collect login events, verification tokens, two-factor authentication status, password reset metadata, device/browser information, and audit information needed to protect accounts.

6. How We Use Information. We use information to create and secure accounts, verify identity, process manual deposits and withdrawals, manage dealership visibility evaluations, provide support, send notifications, detect fraud, comply with law, and improve the Platform.

7. Email and Notifications. We may send account verification emails, password change/reset confirmations, security alerts, deposit/withdrawal notices, welcome messages, and platform announcements.

8. Service Providers. We may use trusted providers for email delivery, analytics, customer support, hosting, database infrastructure, and security operations. Providers may process data only as needed to deliver these services.

9. Data Sharing. We do not sell personal information. We may share information when required by law, to prevent fraud or abuse, to enforce policies, or with service providers operating under appropriate safeguards.

10. Data Security. We use access controls, hashed passwords, secure tokens, HTTPS-only cookies where applicable, rate limiting, validation, and administrative controls to reduce risk. No system is completely risk-free.

11. Data Retention. We retain account, KYC, transaction, and security records for as long as needed for service delivery, compliance, dispute handling, fraud prevention, and legal obligations.

12. User Rights. Depending on your location, you may request access, correction, deletion, restriction, or portability of your personal data. Some records may be retained when required for compliance or fraud prevention.

13. Cookies and Local Storage. The Platform may use cookies and local storage for authentication, preferences, analytics, security, and app functionality.

14. International Processing. Data may be processed in countries where the Platform, hosting providers, or service providers operate. We apply reasonable safeguards when data is transferred.

15. Children. The Platform is not intended for users under 18 years old.

16. Policy Updates. We may update this Privacy Policy. Material changes may be announced by email, in-app notification, or dashboard announcement.

17. Account Deletion. Users can delete their account from Settings > Delete Account. When deletion is confirmed, personal profile data is removed or anonymized and the account is disabled. Some transaction, KYC, security, and fraud-prevention records may be retained when required for compliance, dispute handling, security, or legal obligations.

18. Contact. For privacy questions or requests, contact support through the Platform support channels.

Â© 2026 Hallam Station. All rights reserved.`;



export function parseLegalSections(text: string) {
  const normalized = text.trim();
  if (!normalized) return [];
  const chunks = normalized.split(/\n(?=\d+\.\s+)/).map(section => section.trim()).filter(Boolean);
  return chunks.map((section, index) => {
    const match = section.match(/^(\d+)\.\s+([^.\n]+)\.?\s*([\s\S]*)$/);
    if (!match) return { title: `Section ${index + 1}`, content: section };
    return { title: match[2].trim(), content: match[3].trim() };
  });
}


