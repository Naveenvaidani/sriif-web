# SRIIF portal: flow rules

Decisions from the SRIIF team that override the SRS where they differ.

## Rules

1. **Email OTP only.** No SMS or phone OTP. A phone number is kept for contact, not for login.
2. **No self-registration.** Only a SRIIF admin onboards a startup and creates its team logins.
   Founders send an "Apply for incubation" request from the website; it lands in Admin → Onboarding requests.
3. **No double entry.** Data is typed once, by the person who owns it, and every other screen reads it from there.
4. **Mentors have no login.** Admins assign mentors to startups and tickets; mentors work with SRIIF directly.
5. **Payments by bank transfer / UPI with a reference (UTR).** The startup enters the reference, an admin verifies it.
   An online gateway is added only when the university provides a gateway account.

## Where each piece of data is entered (single source)

| Data | Entered by | Where | Read by |
|---|---|---|---|
| Applicant name, startup, email, idea, stage | Founder | Website → Apply | Onboarding form (prefilled) |
| Startup record, team logins, program, cohort | Admin | Admin → Onboard | Every portal and admin screen |
| Facilities, seat types, rates, capacity, who may book | Admin | Admin → Facilities → Spaces & rates | Public Facilities page, booking form, onboarding seat picker, billing, occupancy |
| Seats held | Admin (on onboarding or approving a startup's request) | Onboard / Facilities → Seat requests | Billing, occupancy, startup portal |
| Billing cycle, GST, bank details | Admin | Billing → Settings | Billing run, invoices, receipts |
| Profile, pitch, website, address | Startup | Portal → Profile | Admin view, Startup Profile PDF, letters |
| PAN, GSTIN, CIN, DPIIT, bank, legal name | Startup, approved by admin | Portal → Profile (goes to E-verification) | Invoices (approved values only) |
| PAN | Derived from GSTIN when GSTIN is given | — | Compliance block |
| Documents | Startup | Documents vault | E-verification, milestone evidence (picked from vault, not re-uploaded) |
| Milestones | Admin | Startup view → Progress | Startup Progress page, quarterly report summary, dashboard % |
| Quarterly numbers | Startup | Progress report (prefilled from last quarter) | Insights, impact reports |
| Facility bookings | Startup (or admin on their behalf) | Facilities | Calendar, billing (hours × facility rate) |
| Tickets | Startup | Support | Admin helpdesk; assigned mentor/staff recorded on the ticket |

## Uploads

Every upload (KYC, documents vault, pitch deck, cap table, funding proof, annual review, File custom fields) is stored on the server
(`UPLOAD_DIR/files`, table `StoredFile`) and read through `/api/files/<id>`: admins see all, a startup only its own.
PDF, JPG, PNG, DOCX, PPTX, XLSX, CSV up to 10 MB; the content must match the extension. Startups upload; only SRIIF verifies or rejects
(with a reason the startup sees). Building blocks: `FileUpload`, `FileActions`, `VerifyActions`, `ReviewBadge` in `src/components/files.tsx`.

## What admins can change without code

| Setting | Where | Used by |
|---|---|---|
| Document types, KYC types, ticket categories, sectors, booking slots, programs, default cohort | Setup → Lists & options | Every form, checklist, filter and the billing hours |
| Extra fields on Startup, Apply form, Quarterly report, Ticket | Setup → Custom fields | Those forms, list columns, exports |
| Facilities, seat types, rates | Facilities → Spaces & rates | Website, bookings, onboarding, billing |
| List columns, filters, saved views | Each list's toolbar (per browser) | All startups, Onboarding requests, Tickets (List) |
| Dashboard widgets: show, hide, order, width | Dashboard → Customise (per browser) | Admin dashboard |

Answers on the Apply form carry over to Startup custom fields with the same label when the startup is onboarded.

## Out of scope for now

SMS OTP, self-registration, online payment gateway, malware scanning of uploads, backup UI.
