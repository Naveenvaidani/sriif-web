// Sidebar menus for each portal role.
/** icon = lucide icon key mapped in portal-shell (strings so layouts can stay server components). */
export type Tab = { label: string; href: string };
export type NavItem = { label: string; href: string; group?: string; icon: string; tabs?: Tab[] };

/** Six areas; related pages are tabs inside each (no page removed). */
export const startupNav: NavItem[] = [
  { label: "Dashboard", href: "/portal", icon: "home", tabs: [{ label: "Overview", href: "/portal" }, { label: "Events & forms", href: "/portal/events" }] },
  { label: "My startup", href: "/portal/profile", icon: "building", tabs: [
    { label: "Profile & pitch", href: "/portal/profile" }, { label: "Team & KYC", href: "/portal/team" }, { label: "Documents", href: "/portal/documents" },
    { label: "Cap table", href: "/portal/cap-table" }, { label: "Funding", href: "/portal/funding" }, { label: "Awards & media", href: "/portal/awards" },
  ] },
  { label: "Progress & reports", href: "/portal/progress", icon: "chart", tabs: [
    { label: "Progress review", href: "/portal/progress" }, { label: "Letters & PDFs", href: "/portal/letters" },
  ] },
  { label: "Facilities", href: "/portal/facilities", icon: "door" },
  { label: "Billing & payments", href: "/portal/invoices", icon: "receipt" },
  { label: "Help desk", href: "/portal/tickets", icon: "help", tabs: [
    { label: "Support tickets", href: "/portal/tickets" }, { label: "Messages", href: "/portal/messages" },
  ] },
];

/** Accounts staff: billing only. */
export const accountsNav: NavItem[] = [
  { label: "Billing & dues", href: "/accounts", icon: "receipt" },
];

/** Six top-level areas; each shows its pages as tabs at the top. */
export const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "home", tabs: [
    { label: "Analytics", href: "/admin" }, { label: "All insights", href: "/admin/insights" }, { label: "Impact reports", href: "/admin/reports" }, { label: "Audit log", href: "/admin/audit" },
  ] },
  { label: "Startups", href: "/admin/startups", icon: "building", tabs: [
    { label: "All startups", href: "/admin/startups" }, { label: "Onboarding requests", href: "/admin/requests" }, { label: "Onboard", href: "/admin/onboard" },
    { label: "E-verification", href: "/admin/verification" }, { label: "Progress reviews", href: "/admin/reviews" }, { label: "Mentors", href: "/admin/mentors" },
  ] },
  { label: "Facilities", href: "/admin/bookings", icon: "calendar" },
  { label: "Billing", href: "/admin/billing", icon: "receipt" },
  { label: "Helpdesk", href: "/admin/tickets", icon: "help", tabs: [
    { label: "Tickets", href: "/admin/tickets" }, { label: "Messages", href: "/admin/messages" }, { label: "Website inbox", href: "/admin/inbox" }, { label: "Announcements", href: "/admin/notices" }, { label: "Forms & events", href: "/admin/forms" },
  ] },
  { label: "Setup", href: "/admin/cms", icon: "globe", tabs: [
    { label: "Website content", href: "/admin/cms" }, { label: "Lists & options", href: "/admin/settings" }, { label: "Custom fields", href: "/admin/fields" },
  ] },
];
