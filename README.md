# Student Registration & Management System

A responsive student registration and record-management dashboard for **Erkab Skill Training Organization**. The application is built with HTML, CSS, and vanilla JavaScript, and stores its records in the browser's LocalStorage.

## Main objectives

- Make it easy for academy staff to register and maintain student information.
- Present enrollment totals and course and gender summaries at a glance.
- Keep student records searchable and filterable without requiring a server.
- Provide a clear, beginner-friendly example of how a small browser application works.

## Features

- Dashboard with total students, active courses, gender counts, course enrollment, and recent student profile cards.
- Student registration with an optional manually entered ID or a generated unique ID, photograph preview, and validation.
- Student directory with search by name, ID, email, phone, course, or department.
- Course and department filters, record details, editing, and deletion confirmation.
- Responsive navigation, a student table, inline feedback notifications, and empty states.
- LocalStorage persistence in the current browser.

## Technologies

- HTML5 for the page structure and form controls.
- CSS3 for layout, styling, responsive breakpoints, and visual states.
- Vanilla JavaScript (ES6+) for validation, rendering, interactions, and data management.
- Browser LocalStorage for persistence.

No frontend framework or package installation is required. Google Fonts are requested over the network for typography; the page falls back to system sans-serif fonts if they are unavailable.

## Folder structure

```text
student-registration-app/
├── index.html
├── README.md
├── .gitignore
└── assets/
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## Installation and running

1. Download or copy the `student-registration-app` folder.
2. Open `index.html` in a modern browser.
3. If your browser restricts LocalStorage for pages opened as local files, serve the folder with any simple static web server and open its local URL. No server-side application is needed.

Records are specific to the browser and device used. Clearing site data or using a different browser will not transfer the records.

## How LocalStorage works

`app.js` reads the `erkab-student-records-v1` key when the page loads. Student objects are serialized as JSON and saved with `localStorage.setItem()` after a successful registration, edit, or deletion. The browser keeps this data between visits. Photographs are stored as small base64 data URLs; each uploaded image is limited to 2 MB to reduce storage usage. LocalStorage is not encrypted, synced, or backed up, so do not treat this demo as a secure production database.

## Beginner-friendly code guide

### `index.html` — page structure

The HTML file provides the application's content and controls:

- `<head>` contains the page title, viewport settings, and links to the stylesheet and JavaScript file. The script uses `defer`, so it runs after the browser has parsed the HTML.
- `<aside>` holds the sidebar brand and navigation links.
- `<header>` contains the page breadcrumb and administrator profile.
- `<main>` contains the dashboard, student directory, and registration form. Each section has an `id` that JavaScript uses to navigate between views.
- `<section>` and `<article>` group related dashboard cards and content.
- `<form>`, `<label>`, `<input>`, and `<select>` provide accessible registration controls. Labels connect to controls using matching `for` and `id` attributes.
- `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, and `<td>` give student records a meaningful tabular structure.
- `<button>` elements perform actions; their `type` attributes prevent accidental form submission.
- The modal uses `role="dialog"` and `aria-modal="true"` to identify its purpose for assistive technology.

The HTML links to `assets/css/style.css` and `assets/js/app.js`, so presentation and behavior remain in their required separate files.

### `assets/css/style.css` — presentation

The stylesheet controls the visual design and layout:

- CSS custom properties in `:root` (such as `--purple`, `--ink`, and `--line`) define reusable theme colors.
- `display: grid` and `display: flex` arrange dashboards, forms, and toolbars without a layout framework.
- `gap`, `padding`, and `margin` provide consistent spacing.
- `border`, `border-radius`, and `box-shadow` create the cards and controls.
- `:hover` and `:focus` styles make interactive controls easier to recognize.
- `@media` rules adjust the sidebar, cards, forms, and table for tablet and mobile widths.
- The `.active-section` class determines which main page view is visible.

### `assets/js/app.js` — behavior

The JavaScript file handles the data and interactions:

- `STORAGE_KEY` names the LocalStorage entry; `students` is the in-memory array used while the page is open.
- `loadStudents()` reads saved JSON and safely handles malformed or unavailable storage.
- `saveStudents()` serializes the student array and writes it to LocalStorage.
- `generateStudentId()` creates an `ERK-`-prefixed ID when no ID is entered and checks that it is not already in use. Manually entered IDs are also checked for duplicates.
- `validateForm()` checks required values, email format, age, phone length, and image constraints before saving.
- `registerStudent()` creates a record or updates the selected record, saves it, refreshes the UI, and displays a notification.
- `displayStudents()`, `searchStudents()`, and `filterStudents()` render the directory and apply search and filter controls.
- `viewStudent()`, `editStudent()`, and `deleteStudent()` show record details, load a record into the form, and delete after confirmation.
- `calculateStatistics()` counts students and builds the course and gender summaries.
- `renderApplication()` refreshes the dashboard, recent profile cards, filters, and directory together.
- `escapeHTML()` safely encodes user-entered text before inserting it into HTML.

### Events, DOM updates, and how the files communicate

The HTML gives controls stable IDs such as `studentForm` and `studentSearch`. JavaScript calls `document.getElementById()` to find those controls, then attaches event listeners for form submission, search input, filter changes, photo selection, navigation, and row actions. On an event, functions read or update the DOM, change the `students` array, and save data when required. For example, submitting the form triggers `registerStudent()`, which validates the fields, updates LocalStorage through `saveStudents()`, and redraws the table and dashboard. CSS class names on those same HTML elements determine how the updated content looks.

## Future improvements

- Add a secure server and database with authentication and role-based permissions.
- Add export/import, backups, pagination, and audit history.
- Add course management and enrollment status tracking.
- Add stronger accessibility review and automated browser tests.

## Developer information

**Organization:** Erkab Skill Training Organization  
**Project:** Student Registration & Management System  
**Developer:** Erkab Academy development team  

This project is an educational starter application. Adapt and review its data-handling approach before using it with real student information.
