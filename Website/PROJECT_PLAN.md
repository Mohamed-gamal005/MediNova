# MediNova Clinic — Front-End UI/UX Master Specification & Page-by-Page Roadmap

> This document defines the complete front-end architecture, UI/UX design system, requirement mappings, and page-by-page build plan for **MediNova Clinic (Project 3: Clinic Appointment Booking System)**. No HTML, CSS, or JavaScript code will be written until the plan is reviewed and approved.

---

## 1. Project Overview & Actors

**MediNova Clinic** is a Clinic Appointment Booking System built with **semantic HTML5**, **modern CSS3**, and **minimal JavaScript**. It supports three user roles and six core domain entities reflected directly across the user interface:

### Main Actors
1. **Patient** — Registers, logs in, browses doctors by specialty, views doctor profiles and available time slots, selects a payment method (`Cash` or `Credit/Debit Card`), books/reschedules/cancels appointments, views appointment history, leaves ratings & reviews, and manages personal profile info.
2. **Doctor** — Logs in, views daily and upcoming schedules, manages working days/hours/availability, inspects detailed appointment records, views patient profiles & medical details, and manages personal profile info.
3. **Administrator** — Logs in, manages doctor accounts (`Add`, `View`, `Update`, `Deactivate`), manages medical specialties (`Add`, `View`, `Update`, `Deactivate`), manages appointment records (`View`, `Confirm`, `Reject`, `Update Status`), and manages patient records (`View`, `Update`, `Deactivate`).

### Core Domain Entities Reflected in the UI
- `Patient` (ID, Full Name, Email, Phone, DOB, Gender, Blood Type, Allergies, Account Status)
- `Doctor` (ID, Name, Specialty, Qualifications, Experience, Fee, Clinic Room, Bio, Rating, Account Status)
- `Specialty` (ID, Name, Description, Doctor Count, Status)
- `Appointment` (ID, Patient, Doctor, Date, TimeSlot, Reason for Visit, Appointment Count, Payment Method, Status)
- `TimeSlot` (Slot ID, Doctor, Date, Start/End Time, Availability State: Available / Booked / Blocked)
- `Administrator` (ID, Name, Email, Role)

---

## 2. Tech Stack & "CSS-First / Minimal-JS" Architecture

To honor the requirement of keeping JavaScript minimal while delivering a rich, interactive UI/UX:

### HTML5 (Structure & Native Form Validation)
- Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<aside>`, `<footer>`).
- Native form controls and browser-enforced validation (`required`, `type="email"`, `type="tel"`, `type="date"`, `minlength`, `pattern`) so forms validate cleanly without heavy JS.

### CSS3 (~95% of UI Interactivity)
- **Light & Dark Mode (`NFR02`)**: CSS Custom Properties (`:root` and `[data-theme="dark"]` / `:has(#theme-toggle:checked)`).
- **Pure CSS `:has()` & `:checked` Patterns**:
  - **Payment Method Toggle (`FR07`)**: Selecting `Pay by Credit/Debit Card` reveals card number/expiry/CVV fields; selecting `Pay by Cash` hides them and displays clinic-desk payment instructions.
  - **Specialty Filtering (`FR05`)**: Radio-button filter pills on `doctors.html` filter doctor cards by specialty (`All`, `Cardiology`, `Dermatology`, `Pediatrics`, `Neurology`, `Orthopedics`, `Dentistry`).
  - **Multi-Tab Views**: Radio-controlled tabs on `my-appointments.html` (`Upcoming`, `Completed`, `Cancelled`) and `admin-dashboard.html` (`Doctors`, `Specialties`, `Appointments`, `Patients`).
  - **5-Star Rating Widget (`NFR04`)**: Pure CSS hover/checked star selector (`flex-direction: row-reverse` + `~`) for post-appointment doctor feedback.
  - **Mobile Hamburger Navigation (`NFR07`)**: Checkbox toggle (`#nav-toggle:checked`) opening/closing the responsive menu drawer on tablets and phones.
- **Pure CSS `:target` Modals & Confirmation Banners (`NFR05`)**:
  - Zero-JS modals/dialogs using anchor links (`href="#modal-cancel"`, `href="#modal-confirm"`, `href="#modal-details"`, etc.) and `:target` styling for confirmations, rescheduling, appointment details, patient profiles, and Admin CRUD forms.

### Minimal JavaScript (`js/main.js`, ~25–30 lines total)
JavaScript is strictly limited to two small conveniences that pure CSS cannot persist across separate `.html` pages:
1. **Theme Persistence (`NFR02`)**: Save and restore the user's Dark/Light mode choice in `localStorage` across page navigations.
2. **Role-Based Login Redirect (`FR02`)**: On `login.html`, read the selected role radio button (`Patient`, `Doctor`, or `Admin`) on form submit and navigate directly to the corresponding dashboard (`patient-dashboard.html`, `doctor-dashboard.html`, or `admin-dashboard.html`) so evaluators can test every role smoothly.

---

## 3. UI/UX Design System & Non-Functional Requirements (`NFR01`–`NFR07`)

### Color Palette (Healthcare Clean + Dark Mode)
| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#F8FAFC` | `#0B1120` | Page background |
| `--bg-surface` | `#FFFFFF` | `#1E293B` | Cards, forms, modals, tables |
| `--bg-subtle` | `#F1F5F9` | `#0F172A` | Secondary panels, table headers |
| `--text-primary` | `#0F172A` | `#F1F5F9` | Headings, body text |
| `--text-muted` | `#475569` | `#94A3B8` | Labels, metadata, timestamps |
| `--primary` | `#0D9488` (Medical Teal) | `#2DD4BF` | Primary CTAs, active links |
| `--accent` | `#0EA5E9` (Clinical Sky) | `#38BDF8` | Highlights, focus rings, badges |
| `--border` | `#E2E8F0` | `#334155` | Card & input borders |
| `--status-success` | `#10B981` | `#34D399` | Confirmed, Available, Active |
| `--status-warning` | `#F59E0B` | `#FBBF24` | Pending, Rescheduled |
| `--status-danger` | `#EF4444` | `#F87171` | Cancelled, Rejected, Conflict, Deactivated |

### Typography, Performance & Compatibility (`NFR01`, `NFR06`)
- **Fonts**: System UI / `Inter` fallback stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`) — zero render-blocking external font bloat so pages load well under **3 seconds (`NFR01`)**.
- **Icons**: Lightweight inline SVGs (no heavy external icon packs).
- **Cross-Browser (`NFR06`)**: Standard CSS Grid, Flexbox, CSS Variables, and clean fallback styles verified for Chrome, Edge, Firefox, and Safari.

### Alerts, Notifications & Confirmations (`NFR03`, `NFR05`)
- **System Alerts & Notifications (`NFR03`)**: Top-bar notification bell badge with CSS toggle dropdown + contextual inline alert banners (Info, Warning, Scheduling Conflict Error).
- **Confirmation Messages (`NFR05`)**: Dedicated `:target` confirmation modals/banners after Registration, Booking, Rescheduling, Cancelling, Profile Update, Doctor Availability Save, Rating Submission, and Admin CRUD actions.

### Multi-Device Responsiveness (`NFR07`)
- Responsive breakpoints at **`1024px`** (tablet), **`768px`** (mobile landscape / hamburger menu), and **`480px`** (mobile portrait).
- Responsive grids (`auto-fit`, `minmax(...)`) for cards and horizontal scroll wrappers / stacked card layouts for data tables.

---

## 4. Site Navigation Flow

```mermaid
flowchart TD
    Landing["Landing Page (index.html)"] --> Login["Login Page (login.html)"]
    Landing --> Register["Patient Registration (register.html)"]
    Landing --> Doctors["Doctors List (doctors.html)"]

    Register -->|"Success Confirmation"| Login
    Login -->|"Role: Patient"| PDash["Patient Dashboard (patient-dashboard.html)"]
    Login -->|"Role: Doctor"| DDash["Doctor Dashboard (doctor-dashboard.html)"]
    Login -->|"Role: Admin"| ADash["Admin Dashboard (admin-dashboard.html)"]

    PDash --> Doctors
    PDash --> MyAppts["My Appointments (my-appointments.html)"]
    PDash --> Profile["Manage Profile (profile.html)"]

    Doctors -->|"View Profile"| DocProf["Doctor Profile (doctor-profile.html)"]
    Doctors -->|"Book Now"| Booking["Appointment Booking (book-appointment.html)"]
    DocProf -->|"Book Appointment"| Booking
    Booking -->|"Booking Confirmed"| MyAppts

    DDash --> Profile
    ADash --> Profile
    PDash -.->|"Log Out"| Login
    DDash -.->|"Log Out"| Login
    ADash -.->|"Log Out"| Login
```

---

## 5. Page-by-Page Build Roadmap

We will build the application **one page at a time** in the order below:

### Shared Foundation (Built alongside Page 1)
- `css/style.css`: Design tokens (Light + Dark mode), typography, navbar, mobile drawer, buttons, badges, cards, forms, alert banners, `:target` modal framework, responsive utilities.
- `js/main.js`: ~25–30 lines for Dark Mode `localStorage` persistence and Login role redirect.

---

### Page 1: Clinic Landing / Home Page (`index.html`) *(Optional Entry Page)*
- **Purpose**: Welcoming public entry point introducing MediNova Clinic and linking directly to key patient flows.
- **Sections & Controls**:
  - Top navbar (`Home`, `Doctors`, `Login`, `Register`, Dark Mode toggle).
  - Hero banner with primary `"Book an Appointment"` and `"Browse Doctors"` CTAs.
  - Featured Medical Specialties grid (clickable links to `doctors.html`).
  - Top-Rated Doctors preview cards + clinic highlights.
  - Footer with clinic hours & quick navigation links.

### Page 2: Login Page (`login.html`)
- **Mapped Requirements**: `FR02` (User Authentication), Login Use Case, `NFR02`, `NFR03`, `NFR05`.
- **Sections & Controls**:
  - Centered split/card authentication layout.
  - **Role Selector** (`Patient`, `Doctor`, `Admin`) using styled radio pills.
  - Email & Password inputs with native validation + `"Remember me"` checkbox.
  - Inline error/alert banner showcase for invalid credentials (`NFR03`).
  - Quick Demo Portal shortcuts so any role can be previewed in one click.
  - Link to `register.html` (`"New patient? Create an account"`).

### Page 3: Patient Registration Page (`register.html`)
- **Mapped Requirements**: `FR01` (Patient Registration), Register Use Case, `NFR05`.
- **Sections & Controls**:
  - Personal Information fields: Full Name, Email, Phone Number, Date of Birth, Gender.
  - Basic Medical Info fields: Blood Type dropdown, Known Allergies (optional).
  - Security fields: Password & Confirm Password + Terms checkbox.
  - `"Create Account"` button triggering a `:target` Registration Confirmation modal (`NFR05`) with a direct link to `login.html`.

### Page 4: Patient Dashboard (`patient-dashboard.html`)
- **Mapped Requirements**: Suggested Front-End Page, `NFR03`, `FR05` shortcuts, `FR11` summary.
- **Sections & Controls**:
  - Authenticated Patient Navbar (`Dashboard`, `Doctors`, `My Appointments`, `Profile`, Notification Bell, Dark Mode toggle, `Log Out`).
  - **System Alert / Notification Banner (`NFR03`)**: Reminder for upcoming appointment or clinic notice.
  - Summary KPI Cards: Upcoming Appointments, Completed Visits, Available Specialties.
  - **Next Upcoming Appointment Card** with quick `"Reschedule"` / `"View Details"` links.
  - **Browse by Specialty** quick-filter chips linking to `doctors.html`.

### Page 5: Doctors List & Browse by Specialty (`doctors.html`)
- **Mapped Requirements**: `FR05` (Browse Doctors by Specialty), Browse Doctors by Specialties Use Case, `NFR04`, `NFR07`.
- **Sections & Controls**:
  - Search input bar (UI layout for Doctor Name / Keyword).
  - **Pure-CSS Specialty Filter Pills (`:has()` / `:checked`)**: `All Specialties`, `Cardiology`, `Dermatology`, `Pediatrics`, `Neurology`, `Orthopedics`, `Dentistry`.
  - Responsive **Doctor Cards Grid**: Avatar/photo placeholder, Doctor Name, Specialty badge, Star Rating + review count (`NFR04`), Experience & Consultation Fee, Next Available Slot badge, `"View Profile"` -> `doctor-profile.html`, `"Book Appointment"` -> `book-appointment.html`.

### Page 6: Doctor Profile (`doctor-profile.html`)
- **Mapped Requirements**: `FR04` (View Doctor Profile), `FR06` preview, `NFR04` (Doctor Review & Rating Feedback).
- **Sections & Controls**:
  - Doctor Header Card: Photo, Full Name, Specialty, Average Rating (`4.9 ★`), Experience, Clinic Room, Consultation Fee, Primary `"Book Appointment"` button.
  - About / Biography & Qualifications / Certifications list.
  - **Available Appointment Slots Preview (`FR06`)**: Upcoming dates and selectable time chips linking straight to `book-appointment.html`.
  - **Patient Reviews & Ratings Section (`NFR04`)**: Rating breakdown bars + existing patient review cards.

### Page 7: Appointment Booking (`book-appointment.html`)
- **Mapped Requirements**: `FR06` (View Available Appointment Slots), `FR07` (Select Payment Method), `FR08` (Book Appointment), Example Scenario (Conflict check), `NFR03`, `NFR05`.
- **Sections & Controls**:
  - **Step 1 — Selected Doctor Summary Card** (Doctor, Specialty, Fee, option to switch doctor).
  - **Step 2 — Date & TimeSlot Picker (`FR06`)**: Date selector + Time Slot grid distinguishing **Available** (selectable radio pills), **Booked / Scheduling Conflict** (disabled with conflict warning alert visual `NFR03`), and **Selected** states.
  - **Step 3 — Visit Details**: Reason for Visit textarea + optional Visit Type (`In-Person Consultation` / `Follow-up`).
  - **Step 4 — Payment Method Selector (`FR07`)**: Pure-CSS radio toggle between:
    - `Pay by Cash` (shows clinic reception cash payment note).
    - `Pay by Credit/Debit Card` (reveals Cardholder Name, Card Number, Expiry Date, CVV fields).
  - **Booking Summary Sidebar** + `"Confirm Appointment"` CTA opening a `:target` **Booking Confirmation Modal (`NFR05`)** with booking reference ID and link to `my-appointments.html`.

### Page 8: My Appointments (`my-appointments.html`)
- **Mapped Requirements**: `FR09` (Reschedule), `FR10` (Cancel), `FR11` (View My Appointments), `NFR04` (Rate & Review), `NFR05` (Confirmation Messages).
- **Sections & Controls**:
  - Pure-CSS Tabs (`Upcoming`, `Completed`, `Cancelled`).
  - Appointment Cards / Table: Doctor Name, Specialty, Date, Time Slot, Payment Method, Status Badge (`Confirmed`, `Pending`, `Completed`, `Cancelled`).
  - **Reschedule Modal (`:target`, `FR09`)**: Date + Available Time Slots selector + `"Confirm Reschedule"` -> confirmation banner (`NFR05`).
  - **Cancel Confirmation Modal (`:target`, `FR10`)**: Optional cancellation reason + `"Confirm Cancellation"` -> confirmation banner (`NFR05`).
  - **Leave Review & Rating Modal (`:target`, `NFR04`)** on Completed appointments: Pure-CSS 5-star rating selector + written feedback textarea + `"Submit Review"` confirmation.

### Page 9: Manage User Profile (`profile.html`)
- **Mapped Requirements**: `FR03` (Manage User Profile), View Profile & Update Profile Use Cases, `NFR05`.
- **Sections & Controls**:
  - Profile Summary Card (Avatar, Full Name, Role Badge, Member Since, Account Status).
  - **Editable Profile Form**: Full Name, Email, Phone, Date of Birth, Address, Emergency Contact, and Medical Info (Blood Group, Allergies).
  - **Security / Password Section**: Current Password, New Password, Confirm Password.
  - `"Save Changes"` button triggering a `:target` confirmation message (`NFR05`).

### Page 10: Doctor Dashboard (`doctor-dashboard.html`)
- **Mapped Requirements**: `FR12` (View Doctor Schedule), `FR13` (Manage Availability), `FR14` (View Appointment Details), `FR15` (View Patient Profile), `FR02` (Log out), `NFR03`, `NFR05`.
- **Sections & Controls**:
  - Doctor Navigation (`Schedule`, `Availability`, `Profile`, Notification Bell, Dark Mode toggle, `Log Out`).
  - KPI Cards: Today's Appointments, Pending Consultations, Weekly Total, Average Rating.
  - **Tab 1 — Daily & Upcoming Schedule (`FR12`)**: Date filter (`Today`, `Tomorrow`, `This Week`) + Schedule Table/List with `"View Details"` and `"View Patient"` actions.
  - **Tab 2 — Manage Availability (`FR13`)**: Working Days checkboxes (`Sun`–`Sat`), Working Hours (`Start Time` / `End Time`), Slot Duration (`15`, `30`, `45 min`), Block Break/Holiday toggle, `"Save Availability"` -> confirmation message (`NFR05`).
  - **Modal — Appointment Details (`:target`, `FR14`)**: Explicitly displays **Patient Name**, **Appointment Date**, **Time**, **Reason for Visit**, **Number of Appointments** (patient's visit count), and **Appointment Status**.
  - **Modal — Patient Profile (`:target`, `FR15`)**: Explicitly displays **Personal Information**, **Contact Details**, and **Relevant Medical Information** (Blood Type, Allergies, Conditions, Past Visits).

### Page 11: Admin Dashboard (`admin-dashboard.html`)
- **Mapped Requirements**: `FR16` (Manage Doctors and Specialties), `FR17` (Manage Patients and Appointments), all 15 Admin Use Cases, `FR02` (Log out), `NFR05`.
- **Sections & Controls**:
  - Admin Navigation + Overview KPI Cards (`Total Doctors`, `Active Specialties`, `Total Appointments`, `Registered Patients`).
  - **4 Pure-CSS Management Tabs**:
    1. **Manage Doctors (`FR16`)**: Doctors table (`View Doctor`) + **Add Doctor** modal (`#modal-add-doctor`), **Update Doctor** modal (`#modal-edit-doctor`), **Deactivate Doctor Account** confirmation modal (`#modal-deactivate-doctor`).
    2. **Manage Specialties (`FR16`)**: Specialties list/table (`View Specialty`) + **Add Specialty** modal, **Update Specialty** modal, **Deactivate Specialty** confirmation modal.
    3. **Manage Appointments (`FR17`)**: Appointment Records table (`View Appointment Record`) with inline/modal actions to **Confirm Appointment**, **Reject Appointment**, and **Update Appointment Status** (`Pending`, `Confirmed`, `Completed`, `Rejected`, `Cancelled`), each showing a confirmation message (`NFR05`).
    4. **Manage Patients (`FR17`)**: Patient Records table (`View Patient Record`) + **Update Patient Record** modal + **Deactivate Patient Account** confirmation modal.

---

## 6. Complete Requirements Traceability Matrix

### Functional Requirements (`FR01`–`FR17`)
| ID | Requirement | Target Page(s) | Key UI Components |
| :--- | :--- | :--- | :--- |
| `FR01` | Patient Registration | `register.html` | Registration form, validation, confirmation modal |
| `FR02` | User Authentication | `login.html`, all dashboards | Role selector, login form, navbar `Log Out` link |
| `FR03` | Manage User Profile | `profile.html` | Profile view card, Update Profile form, Save confirmation |
| `FR04` | View Doctor Profile | `doctor-profile.html` | Bio, qualifications, fee, reviews, slot preview |
| `FR05` | Browse Doctors by Specialty | `doctors.html`, `patient-dashboard.html` | Pure-CSS specialty filter pills & doctor cards |
| `FR06` | View Available Appointment Slots | `doctor-profile.html`, `book-appointment.html`, `my-appointments.html` | Date picker & Available/Booked slot chips |
| `FR07` | Select Payment Method | `book-appointment.html` | Pure-CSS toggle: `Cash` vs `Credit/Debit Card` fields |
| `FR08` | Book Appointment | `book-appointment.html` | Slot selection, conflict alert, summary, Confirm CTA |
| `FR09` | Reschedule Appointment | `my-appointments.html` | Reschedule modal with new date/slot picker |
| `FR10` | Cancel Appointment | `my-appointments.html` | Cancel confirmation modal + status badge |
| `FR11` | View My Appointments | `my-appointments.html`, `patient-dashboard.html` | `Upcoming` / `Completed` / `Cancelled` tabs |
| `FR12` | View Doctor Schedule | `doctor-dashboard.html` | Daily & upcoming schedule table + date filter |
| `FR13` | Manage Availability | `doctor-dashboard.html` | Working days, hours, slot duration form |
| `FR14` | View Appointment Details | `doctor-dashboard.html` | Modal showing name, date, time, reason, appointment count, status |
| `FR15` | View Patient Profile | `doctor-dashboard.html` | Modal showing personal, contact, and medical info |
| `FR16` | Manage Doctors & Specialties | `admin-dashboard.html` | Doctors & Specialties tabs + Add/View/Update/Deactivate modals |
| `FR17` | Manage Patients & Appointments | `admin-dashboard.html` | Appointments (Confirm/Reject/Status) & Patients (View/Update/Deactivate) |

### Non-Functional & Front-End Requirements (`NFR01`–`NFR07`, `FE1`–`FE4`)
| ID | Requirement | How Implemented in Front-End |
| :--- | :--- | :--- |
| `NFR01` | Page Load Speed (< 3s) | Lightweight HTML5/CSS3, system fonts, inline SVGs, ~25-line JS |
| `NFR02` | Dark Mode Support | CSS variables (`[data-theme="dark"]`) + navbar toggle persisted in `localStorage` |
| `NFR03` | System Alerts & Notifications | Notification bell dropdown + inline info/warning/conflict banners |
| `NFR04` | Doctor Review & Rating Feedback | Reviews section on `doctor-profile.html` + 5-star CSS rating modal on `my-appointments.html` |
| `NFR05` | Confirmation Messages | `:target` confirmation modals/banners on all booking, update, cancel, and admin actions |
| `NFR06` | Cross-Browser Compatibility | Standard HTML5, CSS Grid/Flexbox, custom properties |
| `NFR07` | Multi-Device Responsiveness | Breakpoints (`1024px`, `768px`, `480px`), CSS mobile drawer, responsive tables |
| `FE1`–`FE4` | Clear UI, Main Pages, Forms/Menus, Navigation | Consistent shared navbar/sidebar & linked pages across all 3 actor flows |

---

## 7. Planned Folder Structure (To Be Built Page by Page)

```text
Website/
├── PROJECT_PLAN.md              # Master UI/UX & roadmap documentation (created now)
├── css/
│   └── style.css                # Shared design system, Dark Mode, modals, responsive layout
├── js/
│   └── main.js                  # Minimal JS (~25–30 lines): theme persistence & role login redirect
├── index.html                   # Page 1: Clinic Landing Page (optional entry)
├── login.html                   # Page 2: Role-Based Login
├── register.html                # Page 3: Patient Registration
├── patient-dashboard.html       # Page 4: Patient Dashboard
├── doctors.html                 # Page 5: Doctors List & Specialty Filter
├── doctor-profile.html          # Page 6: Doctor Profile & Reviews
├── book-appointment.html        # Page 7: Appointment Booking & Payment Method
├── my-appointments.html         # Page 8: My Appointments (Reschedule / Cancel / Rate)
├── profile.html                 # Page 9: Manage User Profile
├── doctor-dashboard.html        # Page 10: Doctor Schedule, Availability & Patient Details
└── admin-dashboard.html         # Page 11: Admin Management Console (Doctors, Specialties, Appointments, Patients)
```
