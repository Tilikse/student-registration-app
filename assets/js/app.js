"use strict";

const STORAGE_KEY = "erkab-student-records-v1";
const DEFAULT_PHOTO_LIMIT = 2 * 1024 * 1024;
const students = loadStudents();
let activePhoto = "";
let toastTimer;

const studentForm = document.getElementById("studentForm");
const studentTableBody = document.getElementById("studentTableBody");
const searchInput = document.getElementById("studentSearch");
const courseFilter = document.getElementById("courseFilter");
const departmentFilter = document.getElementById("departmentFilter");
const studentModal = document.getElementById("studentModal");

function loadStudents() {
  try {
    const storedStudents = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(storedStudents)) {
      throw new Error("Saved student data is not a list.");
    }
    return storedStudents.filter((student) => student && typeof student.id === "string");
  } catch (error) {
    console.error("Could not load student records from LocalStorage.", error);
    window.setTimeout(() => showToast("Saved student data could not be read. Check browser storage.", "error"), 0);
    return [];
  }
}

function saveStudents() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    return true;
  } catch (error) {
    console.error("Could not save student records to LocalStorage.", error);
    showToast("Your changes could not be saved. Browser storage may be full.", "error");
    return false;
  }
}

function generateStudentId() {
  let newId;
  do {
    const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
    const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    newId = `ERK-${datePart}-${randomPart}`;
  } while (students.some((student) => student.id === newId));
  return newId;
}

function validateForm() {
  const requiredFields = ["fullName", "gender", "age", "phone", "email", "address", "course", "department", "registrationDate"];
  let isValid = true;

  requiredFields.forEach((fieldId) => {
    const field = document.getElementById(fieldId);
    const errorElement = document.getElementById(`${fieldId}Error`);
    const value = field.value.trim();
    let message = "";

    if (!value) {
      message = "This field is required.";
    } else if (fieldId === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      message = "Enter a valid email address.";
    } else if (fieldId === "age" && (!Number.isInteger(Number(value)) || Number(value) < 1 || Number(value) > 120)) {
      message = "Enter an age between 1 and 120.";
    } else if (fieldId === "phone" && value.replace(/\D/g, "").length < 7) {
      message = "Enter a valid phone number.";
    }

    field.classList.toggle("invalid", Boolean(message));
    field.setAttribute("aria-invalid", String(Boolean(message)));
    errorElement.textContent = message;
    if (message) isValid = false;
  });

  const photoFile = document.getElementById("photoInput").files[0];
  if (photoFile && !["image/jpeg", "image/png", "image/webp"].includes(photoFile.type)) {
    showToast("Choose a JPG, PNG, or WebP image.", "error");
    isValid = false;
  } else if (photoFile && photoFile.size > DEFAULT_PHOTO_LIMIT) {
    showToast("The photograph must be smaller than 2 MB.", "error");
    isValid = false;
  }
  if (!isValid) {
    const firstInvalid = studentForm.querySelector(".invalid");
    if (firstInvalid) firstInvalid.focus();
  }
  return isValid;
}

function registerStudent(event) {
  event.preventDefault();
  if (!validateForm()) {
    showToast("Please review the highlighted fields.", "error");
    return;
  }

  const editingId = document.getElementById("editingStudentId").value;
  const existingStudent = editingId ? students.find((student) => student.id === editingId) : null;
  const enteredStudentId = document.getElementById("studentId").value.trim();
  const record = {
    id: enteredStudentId || editingId || generateStudentId(),
    fullName: document.getElementById("fullName").value.trim(),
    gender: document.getElementById("gender").value,
    age: Number(document.getElementById("age").value),
    phone: document.getElementById("phone").value.trim(),
    email: document.getElementById("email").value.trim(),
    address: document.getElementById("address").value.trim(),
    course: document.getElementById("course").value,
    department: document.getElementById("department").value,
    registrationDate: document.getElementById("registrationDate").value,
    photo: activePhoto,
    createdAt: existingStudent ? existingStudent.createdAt : new Date().toISOString()
  };

  if (students.some((student) => student.id === record.id && student.id !== editingId)) {
    showToast("That student ID already exists. Please try again.", "error");
    return;
  }

  const previousRecord = existingStudent ? { ...existingStudent } : null;
  if (existingStudent) {
    Object.assign(existingStudent, record);
  } else {
    students.unshift(record);
  }
  if (!saveStudents()) {
    if (existingStudent) Object.assign(existingStudent, previousRecord);
    else students.shift();
    return;
  }

  const message = existingStudent ? "Student information updated successfully." : `${record.fullName} was registered successfully.`;
  resetForm();
  renderApplication();
  showToast(message);
  navigateTo("students");
}

function displayStudents(records) {
  const filteredStudents = records || students;
  studentTableBody.innerHTML = filteredStudents.map((student) => `
    <tr class="student-row">
      <td><div class="table-student">${studentPhotoMarkup(student)}<div class="table-student-info"><strong>${escapeHTML(student.fullName)}</strong><small>${escapeHTML(student.email)}</small></div></div></td>
      <td><span class="id-pill">${escapeHTML(student.id)}</span></td>
      <td class="course-cell">${escapeHTML(student.course)}</td>
      <td><span class="department-pill">${escapeHTML(student.department)}</span></td>
      <td>${formatDate(student.registrationDate)}</td>
      <td><div class="action-buttons">
        <button class="row-action" type="button" data-action="view" data-id="${escapeHTML(student.id)}" aria-label="View ${escapeHTML(student.fullName)} details" title="View details"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button class="row-action" type="button" data-action="edit" data-id="${escapeHTML(student.id)}" aria-label="Edit ${escapeHTML(student.fullName)}" title="Edit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 4 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></svg></button>
        <button class="row-action delete" type="button" data-action="delete" data-id="${escapeHTML(student.id)}" aria-label="Delete ${escapeHTML(student.fullName)}" title="Delete"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6"/></svg></button>
      </div></td>
    </tr>`).join("");

  const isEmpty = filteredStudents.length === 0;
  document.getElementById("tableEmpty").classList.toggle("visible", isEmpty);
  document.querySelector(".student-table").hidden = isEmpty;
  document.getElementById("tableResults").textContent = `Showing ${filteredStudents.length} of ${students.length} ${students.length === 1 ? "student" : "students"}`;
  document.getElementById("directoryCount").textContent = `${students.length} ${students.length === 1 ? "student" : "students"}`;
}

function searchStudents() {
  filterStudents();
}

function filterStudents() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedCourse = courseFilter.value;
  const selectedDepartment = departmentFilter.value;
  const filtered = students.filter((student) => {
    const searchable = [student.fullName, student.id, student.email, student.phone, student.course, student.department].join(" ").toLowerCase();
    return searchable.includes(query)
      && (!selectedCourse || student.course === selectedCourse)
      && (!selectedDepartment || student.department === selectedDepartment);
  });
  displayStudents(filtered);
}

function viewStudent(id) {
  const student = students.find((record) => record.id === id);
  if (!student) {
    showToast("This student record could not be found.", "error");
    return;
  }
  document.getElementById("modalContent").innerHTML = `
    <div class="modal-profile-head">${studentPhotoMarkup(student)}<div><h2 id="modalName">${escapeHTML(student.fullName)}</h2><p>${escapeHTML(student.id)} · ${escapeHTML(student.course)}</p></div></div>
    <div class="detail-grid">
      ${detailMarkup("Gender", student.gender)}${detailMarkup("Age", `${student.age} years`)}
      ${detailMarkup("Phone number", student.phone)}${detailMarkup("Email address", student.email)}
      ${detailMarkup("Department", student.department)}${detailMarkup("Registration date", formatDate(student.registrationDate))}
      ${detailMarkup("Address", student.address)}
    </div>
    <div class="modal-actions"><button class="button button-secondary" type="button" data-modal-action="edit" data-id="${escapeHTML(student.id)}">Edit record</button><button class="button button-primary" type="button" data-modal-action="close">Done</button></div>`;
  studentModal.hidden = false;
  document.getElementById("closeModal").focus();
}

function editStudent(id) {
  const student = students.find((record) => record.id === id);
  if (!student) {
    showToast("This student record could not be found.", "error");
    return;
  }
  document.getElementById("editingStudentId").value = student.id;
  ["fullName", "gender", "age", "phone", "email", "address", "course", "department", "registrationDate"].forEach((key) => {
    document.getElementById(key).value = student[key];
  });
  activePhoto = student.photo || "";
  updatePhotoPreview();
  document.getElementById("formPageTitle").textContent = "Edit student";
  document.getElementById("formPageSubtitle").textContent = `Update ${student.fullName}'s student information.`;
  document.querySelector("#submitStudent span").textContent = "Save changes";
  document.getElementById("cancelEdit").hidden = false;
  document.getElementById("studentId").value = student.id;
  clearFormErrors();
  studentModal.hidden = true;
  navigateTo("register");
  document.getElementById("fullName").focus();
}

function deleteStudent(id) {
  const index = students.findIndex((student) => student.id === id);
  if (index === -1) {
    showToast("This student record could not be found.", "error");
    return;
  }
  const student = students[index];
  if (!window.confirm(`Delete ${student.fullName} (${student.id})? This action cannot be undone.`)) return;
  students.splice(index, 1);
  if (!saveStudents()) {
    students.splice(index, 0, student);
    return;
  }
  renderApplication();
  showToast(`${student.fullName}'s record was deleted.`);
}

function calculateStatistics() {
  const maleCount = students.filter((student) => student.gender === "Male").length;
  const femaleCount = students.filter((student) => student.gender === "Female").length;
  const courseCounts = students.reduce((counts, student) => {
    counts[student.course] = (counts[student.course] || 0) + 1;
    return counts;
  }, {});
  const courseEntries = Object.entries(courseCounts).sort((a, b) => b[1] - a[1]);

  document.getElementById("totalStudents").textContent = students.length;
  document.getElementById("activeCourses").textContent = courseEntries.length;
  document.getElementById("maleStudents").textContent = maleCount;
  document.getElementById("femaleStudents").textContent = femaleCount;
  document.getElementById("genderTotal").textContent = students.length;
  const malePercent = students.length ? Math.round((maleCount / students.length) * 100) : 0;
  const femalePercent = students.length ? Math.round((femaleCount / students.length) * 100) : 0;
  document.getElementById("malePercent").textContent = `${malePercent}%`;
  document.getElementById("femalePercent").textContent = `${femalePercent}%`;
  document.getElementById("genderChart").style.setProperty("--male-share", `${malePercent}%`);

  document.getElementById("courseStats").innerHTML = courseEntries.length
    ? courseEntries.slice(0, 6).map(([course, count]) => `
      <div class="course-row"><div class="course-row-head"><span>${escapeHTML(course)}</span><strong>${count}</strong></div>
      <div class="progress-track"><div class="progress-fill" style="width:${Math.round(count / students.length * 100)}%"></div></div></div>`).join("")
    : '<div class="empty-inline">Course statistics will appear once students are registered.</div>';
}

function renderRecentStudents() {
  const recent = [...students].sort((a, b) => (b.createdAt || b.registrationDate).localeCompare(a.createdAt || a.registrationDate)).slice(0, 4);
  const container = document.getElementById("recentStudents");
  if (!recent.length) {
    container.innerHTML = '<div class="empty-state compact-empty"><span class="empty-illustration">✦</span><strong>No students yet</strong><p>New registrations will show up here.</p><button class="button button-secondary button-small" type="button" data-navigate="register">Add your first student</button></div>';
    return;
  }
  container.innerHTML = recent.map((student) => `
    <button class="student-card" type="button" data-action="view" data-id="${escapeHTML(student.id)}">
      <span class="student-card-top">${studentPhotoMarkup(student)}<span class="student-card-name"><strong>${escapeHTML(student.fullName)}</strong><small>${escapeHTML(student.department)}</small></span></span>
      <span class="student-card-course">${escapeHTML(student.course)}</span><span class="student-card-id">${escapeHTML(student.id)}</span>
    </button>`).join("");
}

function renderFilterOptions() {
  const selectedCourse = courseFilter.value;
  const selectedDepartment = departmentFilter.value;
  const courses = [...new Set(students.map((student) => student.course))].sort();
  const departments = [...new Set(students.map((student) => student.department))].sort();
  courseFilter.innerHTML = '<option value="">All courses</option>' + courses.map((course) => `<option value="${escapeHTML(course)}">${escapeHTML(course)}</option>`).join("");
  departmentFilter.innerHTML = '<option value="">All departments</option>' + departments.map((department) => `<option value="${escapeHTML(department)}">${escapeHTML(department)}</option>`).join("");
  courseFilter.value = courses.includes(selectedCourse) ? selectedCourse : "";
  departmentFilter.value = departments.includes(selectedDepartment) ? selectedDepartment : "";
}

function renderApplication() {
  document.getElementById("navStudentCount").textContent = students.length;
  calculateStatistics();
  renderRecentStudents();
  renderFilterOptions();
  filterStudents();
}

function resetForm() {
  studentForm.reset();
  document.getElementById("editingStudentId").value = "";
  document.getElementById("registrationDate").value = getLocalDateString();
  document.getElementById("studentId").value = "";
  document.getElementById("formPageTitle").textContent = "Register a student";
  document.getElementById("formPageSubtitle").textContent = "Add a new student to the Erkab training community.";
  document.querySelector("#submitStudent span").textContent = "Save student record";
  document.getElementById("cancelEdit").hidden = true;
  activePhoto = "";
  updatePhotoPreview();
  clearFormErrors();
}

function clearFormErrors() {
  studentForm.querySelectorAll(".invalid").forEach((field) => {
    field.classList.remove("invalid");
    field.removeAttribute("aria-invalid");
  });
  studentForm.querySelectorAll(".field-error").forEach((error) => { error.textContent = ""; });
}

function updatePhotoPreview() {
  const preview = document.getElementById("photoPreview");
  const initials = document.getElementById("photoInitials");
  if (activePhoto) {
    preview.innerHTML = `<img src="${activePhoto}" alt="Selected student photo">`;
    initials.hidden = true;
    document.getElementById("removePhoto").hidden = false;
  } else {
    preview.innerHTML = "";
    initials.hidden = false;
    initials.textContent = document.getElementById("fullName").value.trim() ? getInitials(document.getElementById("fullName").value) : "+";
    preview.appendChild(initials);
    document.getElementById("removePhoto").hidden = true;
  }
}

function studentPhotoMarkup(student) {
  const alt = escapeHTML(student.fullName);
  return student.photo
    ? `<img class="student-photo" src="${student.photo}" alt="${alt}">`
    : `<span class="student-photo" aria-label="${alt}">${escapeHTML(getInitials(student.fullName))}</span>`;
}

function detailMarkup(label, value) {
  return `<div class="detail-item"><small>${escapeHTML(label)}</small><strong>${escapeHTML(String(value || "—"))}</strong></div>`;
}

function getInitials(name) {
  return String(name || "").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("") || "?";
}

function escapeHTML(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatDate(value) {
  if (!value) return "—";
  const parsedDate = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsedDate.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(parsedDate);
}

function getLocalDateString() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function showToast(message, type) {
  const region = document.getElementById("toastRegion");
  region.innerHTML = `<div class="toast ${type === "error" ? "error" : ""}" role="status"><span class="toast-icon">${type === "error" ? "!" : "✓"}</span><span>${escapeHTML(message)}</span></div>`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { region.innerHTML = ""; }, 4200);
}

function navigateTo(sectionId) {
  const section = document.getElementById(sectionId);
  if (!section) return;
  document.querySelectorAll(".page-section").forEach((item) => item.classList.toggle("active-section", item.id === sectionId));
  document.querySelectorAll(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.section === sectionId));
  document.getElementById("currentPageName").textContent = sectionId === "dashboard" ? "Dashboard" : sectionId === "students" ? "All students" : "Register student";
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("menuToggle").setAttribute("aria-expanded", "false");
  if (window.location.hash !== `#${sectionId}`) window.history.replaceState(null, "", `#${sectionId}`);
}

studentForm.addEventListener("submit", registerStudent);
searchInput.addEventListener("input", searchStudents);
courseFilter.addEventListener("change", filterStudents);
departmentFilter.addEventListener("change", filterStudents);
document.getElementById("clearFilters").addEventListener("click", () => {
  searchInput.value = "";
  courseFilter.value = "";
  departmentFilter.value = "";
  filterStudents();
});
document.getElementById("photoInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > DEFAULT_PHOTO_LIMIT) {
    showToast(file.size > DEFAULT_PHOTO_LIMIT ? "The photograph must be smaller than 2 MB." : "Choose a JPG, PNG, or WebP image.", "error");
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    activePhoto = String(reader.result);
    updatePhotoPreview();
  });
  reader.addEventListener("error", () => showToast("The selected photograph could not be read.", "error"));
  reader.readAsDataURL(file);
});
document.getElementById("removePhoto").addEventListener("click", () => {
  activePhoto = "";
  document.getElementById("photoInput").value = "";
  updatePhotoPreview();
});
document.getElementById("fullName").addEventListener("input", () => {
  if (!activePhoto) updatePhotoPreview();
});
document.getElementById("cancelEdit").addEventListener("click", () => {
  resetForm();
  navigateTo("students");
});
document.getElementById("menuToggle").addEventListener("click", (event) => {
  const sidebar = document.getElementById("sidebar");
  const isOpen = sidebar.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(isOpen));
});
document.getElementById("closeModal").addEventListener("click", () => { studentModal.hidden = true; });
studentModal.addEventListener("click", (event) => {
  if (event.target === studentModal) studentModal.hidden = true;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    studentModal.hidden = true;
    document.getElementById("sidebar").classList.remove("open");
  }
});
document.addEventListener("click", (event) => {
  const navigation = event.target.closest("[data-navigate], .nav-link");
  if (navigation) {
    event.preventDefault();
    navigateTo(navigation.dataset.navigate || navigation.dataset.section);
    return;
  }
  const modalAction = event.target.closest("[data-modal-action]");
  if (modalAction) {
    if (modalAction.dataset.modalAction === "edit") editStudent(modalAction.dataset.id);
    else studentModal.hidden = true;
    return;
  }
  const action = event.target.closest("[data-action]");
  if (!action) return;
  if (action.dataset.action === "view") viewStudent(action.dataset.id);
  if (action.dataset.action === "edit") editStudent(action.dataset.id);
  if (action.dataset.action === "delete") deleteStudent(action.dataset.id);
});

document.getElementById("todayLabel").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date());
document.getElementById("currentYear").textContent = new Date().getFullYear();
document.getElementById("registrationDate").value = getLocalDateString();
const initialSection = ["dashboard", "students", "register"].includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : "dashboard";
renderApplication();
navigateTo(initialSection);
