import "./style.css";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "./firebase.js";
import {
  buildMonthGrid,
  filterNotes,
  getTodayISO,
  groupNotesByStatus,
  makeNewNote,
  normalizeTasks,
  STATUS_LABELS,
  validateNoteInput,
} from "./domain.js";
import { createNoteCard } from "./ui.js";

const elements = {
  authView: document.querySelector("#auth-view"),
  appView: document.querySelector("#app-view"),
  authForm: document.querySelector("#auth-form"),
  authTitle: document.querySelector("#auth-title"),
  authDescription: document.querySelector("#auth-description"),
  authSubmit: document.querySelector("#auth-submit"),
  authToggle: document.querySelector("#auth-toggle"),
  authFeedback: document.querySelector("#auth-feedback"),
  resetPassword: document.querySelector("#reset-password"),
  email: document.querySelector("#email"),
  password: document.querySelector("#password"),
  userBadge: document.querySelector("#user-badge"),
  userEmail: document.querySelector("#user-email"),
  logout: document.querySelector("#logout"),
  totalNotesBadge: document.querySelector("#total-notes-badge"),
  viewBoardBtn: document.querySelector("#view-board-btn"),
  viewCalendarBtn: document.querySelector("#view-calendar-btn"),
  calendarView: document.querySelector("#calendar-view"),
  calPrevMonth: document.querySelector("#cal-prev-month"),
  calNextMonth: document.querySelector("#cal-next-month"),
  calMonthSelect: document.querySelector("#cal-month-select"),
  calYearSelect: document.querySelector("#cal-year-select"),
  calTodayBtn: document.querySelector("#cal-today-btn"),
  calSummary: document.querySelector("#cal-summary"),
  calGrid: document.querySelector("#calendar-grid"),
  noteModal: document.querySelector("#note-modal"),
  modalHeading: document.querySelector("#modal-heading"),
  openNewNote: document.querySelector("#open-new-note"),
  quickAddBtn: document.querySelector("[data-quick-add]"),
  closeModal: document.querySelector("#close-modal"),
  noteForm: document.querySelector("#note-form"),
  noteTitle: document.querySelector("#note-title"),
  notePriority: document.querySelector("#note-priority"),
  noteContent: document.querySelector("#note-content"),
  noteRemarks: document.querySelector("#note-remarks"),
  noteTag: document.querySelector("#note-tag"),
  noteDueDate: document.querySelector("#note-due-date"),
  newTaskInput: document.querySelector("#new-task-input"),
  addTaskBtn: document.querySelector("#add-task-btn"),
  modalTasksList: document.querySelector("#modal-tasks-list"),
  tagSuggestions: document.querySelector("#tag-suggestions"),
  saveNote: document.querySelector("#save-note"),
  cancelEdit: document.querySelector("#cancel-edit"),
  noteFeedback: document.querySelector("#note-feedback"),
  filterQuery: document.querySelector("#filter-query"),
  filterPriority: document.querySelector("#filter-priority"),
  filterTag: document.querySelector("#filter-tag"),
  filterDate: document.querySelector("#filter-date"),
  clearFilters: document.querySelector("#clear-filters"),
  boardFeedback: document.querySelector("#board-feedback"),
  board: document.querySelector("#kanban-board"),
  themeToggle: document.querySelector("#theme-toggle"),
};

let authMode = "login";
let activeView = "board";
let currentUser = null;
let notes = [];
let editingId = null;
let draftTasks = [];
let unsubscribeNotes = null;

const now = new Date();
let calYear = now.getFullYear();
let calMonth = now.getMonth();

function populateYearSelect() {
  const baseYear = new Date().getFullYear();
  elements.calYearSelect.replaceChildren();
  for (let y = baseYear - 3; y <= baseYear + 5; y++) {
    const opt = document.createElement("option");
    opt.value = String(y);
    opt.textContent = String(y);
    elements.calYearSelect.append(opt);
  }
}
populateYearSelect();

function switchWorkspaceView(view) {
  activeView = view;
  const isBoard = view === "board";
  elements.board.hidden = !isBoard;
  elements.calendarView.hidden = isBoard;

  elements.viewBoardBtn.classList.toggle("is-active", isBoard);
  elements.viewBoardBtn.setAttribute("aria-selected", String(isBoard));
  elements.viewCalendarBtn.classList.toggle("is-active", !isBoard);
  elements.viewCalendarBtn.setAttribute("aria-selected", String(!isBoard));

  renderWorkspace();
}

function setFeedback(element, message, type = "") {
  element.textContent = message;
  element.dataset.type = type;
}

function readableAuthError(error) {
  const messages = {
    "auth/email-already-in-use": "Este e-mail já está cadastrado.",
    "auth/invalid-credential": "E-mail ou senha inválidos.",
    "auth/invalid-email": "Informe um e-mail válido.",
    "auth/missing-password": "Informe a senha.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco e tente novamente.",
  };
  return messages[error.code] || "Não foi possível concluir. Tente novamente.";
}

function updateAuthMode() {
  const registering = authMode === "register";
  elements.authTitle.textContent = registering ? "Criar conta" : "Entrar";
  elements.authDescription.textContent = registering
    ? "Cadastre um e-mail e uma senha com pelo menos 6 caracteres."
    : "Use sua conta para acessar seu quadro.";
  elements.authSubmit.textContent = registering ? "Criar conta" : "Entrar";
  elements.authToggle.textContent = registering ? "Já tenho uma conta" : "Ainda não tenho conta";
  elements.password.autocomplete = registering ? "new-password" : "current-password";
  elements.resetPassword.hidden = registering;
  setFeedback(elements.authFeedback, "");
}

function renderModalTasks() {
  elements.modalTasksList.replaceChildren();
  draftTasks.forEach((task, index) => {
    const li = document.createElement("li");
    li.className = "modal-task-row";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.addEventListener("change", () => {
      draftTasks[index].done = checkbox.checked;
      renderModalTasks();
    });

    const span = document.createElement("span");
    span.textContent = task.text;
    if (task.done) span.classList.add("is-done");

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "button button--danger-ghost button--sm";
    removeBtn.textContent = "✕";
    removeBtn.ariaLabel = `Remover tarefa ${task.text}`;
    removeBtn.addEventListener("click", () => {
      draftTasks.splice(index, 1);
      renderModalTasks();
    });

    li.append(checkbox, span, removeBtn);
    elements.modalTasksList.append(li);
  });
}

function addDraftTask() {
  const text = elements.newTaskInput.value.trim();
  if (!text) return;
  if (draftTasks.length >= 30) {
    setFeedback(elements.noteFeedback, "Limite máximo de 30 tarefas por cartão.", "error");
    return;
  }
  draftTasks.push({ text: text.slice(0, 120), done: false });
  elements.newTaskInput.value = "";
  setFeedback(elements.noteFeedback, "");
  renderModalTasks();
  elements.newTaskInput.focus();
}

function openCreateModal(prefillDate = "") {
  editingId = null;
  draftTasks = [];
  elements.noteForm.reset();
  elements.notePriority.value = "media";
  if (prefillDate) {
    elements.noteDueDate.value = prefillDate;
  }
  renderModalTasks();
  elements.modalHeading.textContent = "Novo cartão";
  elements.saveNote.textContent = "Adicionar cartão";
  setFeedback(elements.noteFeedback, "");
  elements.noteModal.showModal();
  elements.noteTitle.focus();
}

function closeNoteModal() {
  editingId = null;
  draftTasks = [];
  elements.noteForm.reset();
  renderModalTasks();
  setFeedback(elements.noteFeedback, "");
  if (elements.noteModal.open) elements.noteModal.close();
}

function syncTagOptions() {
  const currentSelected = elements.filterTag.value;
  const uniqueTags = [...new Set(notes.map((n) => (n.tag || "").trim()).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );

  elements.filterTag.replaceChildren();
  const defaultOption = document.createElement("option");
  defaultOption.value = "all";
  defaultOption.textContent = "Etiqueta: Todas";
  elements.filterTag.append(defaultOption);

  elements.tagSuggestions.replaceChildren();

  for (const tag of uniqueTags) {
    const option = document.createElement("option");
    option.value = tag;
    option.textContent = tag;
    elements.filterTag.append(option);

    const suggestion = document.createElement("option");
    suggestion.value = tag;
    elements.tagSuggestions.append(suggestion);
  }

  elements.filterTag.value = uniqueTags.includes(currentSelected) ? currentSelected : "all";
}

function hasActiveFilters() {
  return (
    elements.filterQuery.value.trim() !== "" ||
    elements.filterPriority.value !== "all" ||
    elements.filterTag.value !== "all" ||
    elements.filterDate.value !== "all"
  );
}

async function moveNote(note, status) {
  if (!currentUser || note.status === status) return;
  try {
    await updateDoc(doc(db, "users", currentUser.uid, "notes", note.id), {
      status,
      order: Date.now(),
      updatedAt: serverTimestamp(),
    });
    elements.boardFeedback.textContent = `${note.title} movida para ${STATUS_LABELS[status]}.`;
  } catch {
    elements.boardFeedback.textContent = `Falha ao mover ${note.title}.`;
  }
}

async function toggleCardTask(note, taskIndex, isDone) {
  if (!currentUser || !Array.isArray(note.tasks)) return;
  const updatedTasks = note.tasks.map((t, i) => (i === taskIndex ? { ...t, done: isDone } : t));
  try {
    await updateDoc(doc(db, "users", currentUser.uid, "notes", note.id), {
      tasks: normalizeTasks(updatedTasks),
      updatedAt: serverTimestamp(),
    });
  } catch {
    elements.boardFeedback.textContent = "Não foi possível atualizar a tarefa.";
  }
}

function editNote(note) {
  editingId = note.id;
  draftTasks = normalizeTasks(note.tasks).map((t) => ({ ...t }));
  elements.modalHeading.textContent = "Editar cartão";
  elements.noteTitle.value = note.title;
  elements.notePriority.value = note.priority || "media";
  elements.noteContent.value = note.content || "";
  elements.noteRemarks.value = note.remarks || "";
  elements.noteTag.value = note.tag || "";
  elements.noteDueDate.value = note.dueDate || "";
  renderModalTasks();
  elements.saveNote.textContent = "Salvar alterações";
  setFeedback(elements.noteFeedback, "");
  elements.noteModal.showModal();
  elements.noteTitle.focus();
}

async function deleteNote(note) {
  if (!currentUser || !window.confirm(`Excluir o cartão “${note.title}”?`)) return;
  try {
    await deleteDoc(doc(db, "users", currentUser.uid, "notes", note.id));
    if (editingId === note.id) closeNoteModal();
    elements.boardFeedback.textContent = `${note.title} foi excluída.`;
  } catch {
    elements.boardFeedback.textContent = `Falha ao excluir ${note.title}.`;
  }
}

function renderCalendar(visibleNotes) {
  elements.calMonthSelect.value = String(calMonth);
  elements.calYearSelect.value = String(calYear);

  const todayISO = getTodayISO();
  const cells = buildMonthGrid(calYear, calMonth);
  const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-`;

  const notesByDate = new Map();
  let scheduledInMonth = 0;

  for (const note of visibleNotes) {
    if (!note.dueDate) continue;
    if (note.dueDate.startsWith(monthPrefix)) scheduledInMonth++;
    const bucket = notesByDate.get(note.dueDate) || [];
    bucket.push(note);
    notesByDate.set(note.dueDate, bucket);
  }

  elements.calSummary.textContent =
    scheduledInMonth === 1
      ? "1 cartão agendado neste mês"
      : `${scheduledInMonth} cartões agendados neste mês`;

  elements.calGrid.replaceChildren();

  for (const cell of cells) {
    const dayEl = document.createElement("div");
    dayEl.className = "calendar-day";
    if (!cell.inCurrentMonth) dayEl.classList.add("is-outside");
    if (cell.dateISO === todayISO) dayEl.classList.add("is-today");
    dayEl.setAttribute("role", "gridcell");

    const dayHeader = document.createElement("div");
    dayHeader.className = "calendar-day__header";

    const dayNum = document.createElement("span");
    dayNum.className = "calendar-day__number";
    dayNum.textContent = String(cell.dayNumber);

    const quickAdd = document.createElement("button");
    quickAdd.type = "button";
    quickAdd.className = "calendar-day__add";
    quickAdd.textContent = "+";
    quickAdd.title = `Criar cartão para ${cell.dateISO.split("-").reverse().join("/")}`;
    quickAdd.setAttribute("aria-label", quickAdd.title);
    quickAdd.addEventListener("click", () => openCreateModal(cell.dateISO));

    dayHeader.append(dayNum, quickAdd);
    dayEl.append(dayHeader);

    const eventsBox = document.createElement("div");
    eventsBox.className = "calendar-day__events";

    const dayNotes = notesByDate.get(cell.dateISO) || [];
    for (const note of dayNotes) {
      const priority = note.priority || "media";
      const eventBtn = document.createElement("button");
      eventBtn.type = "button";
      eventBtn.className = `cal-event cal-event--${priority}`;
      if (note.status === "concluido") eventBtn.classList.add("is-done");
      eventBtn.textContent = note.title;
      eventBtn.title = `${note.title} (${STATUS_LABELS[note.status]}) — Clique para abrir`;
      eventBtn.addEventListener("click", () => editNote(note));
      eventsBox.append(eventBtn);
    }

    dayEl.append(eventsBox);
    elements.calGrid.append(dayEl);
  }
}

function renderWorkspace() {
  const filtering = hasActiveFilters();
  elements.clearFilters.hidden = !filtering;

  const visibleNotes = filterNotes(notes, {
    query: elements.filterQuery.value,
    priority: elements.filterPriority.value,
    tag: elements.filterTag.value,
    date: elements.filterDate.value,
  });

  elements.totalNotesBadge.textContent =
    visibleNotes.length === 1 ? "1 cartão" : `${visibleNotes.length} cartões`;

  if (activeView === "calendar") {
    renderCalendar(visibleNotes);
    return;
  }

  const grouped = groupNotesByStatus(visibleNotes);

  for (const [status, statusNotes] of Object.entries(grouped)) {
    const list = document.querySelector(`[data-list="${status}"]`);
    const counter = document.querySelector(`[data-counter="${status}"]`);
    list.replaceChildren();
    counter.textContent = String(statusNotes.length);

    if (!statusNotes.length) {
      const empty = document.createElement("p");
      empty.className = "empty-column";
      empty.textContent = filtering ? "Nenhum cartão encontrado." : "Solte um cartão aqui";
      list.append(empty);
      continue;
    }

    for (const note of statusNotes) {
      list.append(
        createNoteCard(note, {
          onEdit: editNote,
          onDelete: deleteNote,
          onMove: moveNote,
          onToggleTask: toggleCardTask,
          onDragStart(event, draggedNote) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", draggedNote.id);
          },
        }),
      );
    }
  }
}

function subscribeToNotes(user) {
  unsubscribeNotes?.();
  const notesQuery = query(collection(db, "users", user.uid, "notes"), orderBy("order", "asc"));
  unsubscribeNotes = onSnapshot(
    notesQuery,
    (snapshot) => {
      notes = snapshot.docs.map((noteDocument) => ({ id: noteDocument.id, ...noteDocument.data() }));
      syncTagOptions();
      renderWorkspace();
    },
    () => (elements.boardFeedback.textContent = "Não foi possível carregar as notas."),
  );
}

for (const column of document.querySelectorAll(".kanban-column")) {
  column.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    column.classList.add("is-drag-over");
  });
  column.addEventListener("dragleave", () => column.classList.remove("is-drag-over"));
  column.addEventListener("drop", async (event) => {
    event.preventDefault();
    column.classList.remove("is-drag-over");
    const note = notes.find(({ id }) => id === event.dataTransfer.getData("text/plain"));
    if (note) await moveNote(note, column.dataset.status);
  });
}

elements.viewBoardBtn.addEventListener("click", () => switchWorkspaceView("board"));
elements.viewCalendarBtn.addEventListener("click", () => switchWorkspaceView("calendar"));

elements.calPrevMonth.addEventListener("click", () => {
  calMonth--;
  if (calMonth < 0) {
    calMonth = 11;
    calYear--;
  }
  renderWorkspace();
});

elements.calNextMonth.addEventListener("click", () => {
  calMonth++;
  if (calMonth > 11) {
    calMonth = 0;
    calYear++;
  }
  renderWorkspace();
});

elements.calMonthSelect.addEventListener("change", () => {
  calMonth = Number(elements.calMonthSelect.value);
  renderWorkspace();
});

elements.calYearSelect.addEventListener("change", () => {
  calYear = Number(elements.calYearSelect.value);
  renderWorkspace();
});

elements.calTodayBtn.addEventListener("click", () => {
  const today = new Date();
  calYear = today.getFullYear();
  calMonth = today.getMonth();
  renderWorkspace();
});

elements.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setFeedback(elements.authFeedback, "Aguarde…");
  elements.authSubmit.disabled = true;
  try {
    const action = authMode === "register" ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
    await action(auth, elements.email.value.trim(), elements.password.value);
    elements.authForm.reset();
  } catch (error) {
    setFeedback(elements.authFeedback, readableAuthError(error), "error");
  } finally {
    elements.authSubmit.disabled = false;
  }
});

elements.authToggle.addEventListener("click", () => {
  authMode = authMode === "login" ? "register" : "login";
  updateAuthMode();
});

elements.resetPassword.addEventListener("click", async () => {
  const email = elements.email.value.trim();
  if (!email) {
    setFeedback(elements.authFeedback, "Informe seu e-mail antes de solicitar a recuperação.", "error");
    elements.email.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    setFeedback(elements.authFeedback, "Enviamos as instruções de recuperação para o seu e-mail.", "success");
  } catch (error) {
    setFeedback(elements.authFeedback, readableAuthError(error), "error");
  }
});

elements.logout.addEventListener("click", async () => {
  elements.logout.disabled = true;
  try {
    await signOut(auth);
  } finally {
    elements.logout.disabled = false;
  }
});

elements.openNewNote.addEventListener("click", () => openCreateModal());
elements.quickAddBtn.addEventListener("click", () => openCreateModal());
elements.closeModal.addEventListener("click", closeNoteModal);
elements.cancelEdit.addEventListener("click", closeNoteModal);
elements.noteModal.addEventListener("click", (event) => {
  if (event.target === elements.noteModal) closeNoteModal();
});

elements.addTaskBtn.addEventListener("click", addDraftTask);
elements.newTaskInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addDraftTask();
  }
});

elements.noteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;

  const input = {
    title: elements.noteTitle.value,
    priority: elements.notePriority.value,
    content: elements.noteContent.value,
    remarks: elements.noteRemarks.value,
    tag: elements.noteTag.value,
    dueDate: elements.noteDueDate.value,
    tasks: normalizeTasks(draftTasks),
  };

  const validation = validateNoteInput(input);
  if (!validation.valid) {
    setFeedback(elements.noteFeedback, validation.message, "error");
    return;
  }

  elements.saveNote.disabled = true;
  try {
    if (editingId) {
      await updateDoc(doc(db, "users", currentUser.uid, "notes", editingId), {
        title: input.title.trim(),
        priority: input.priority,
        content: input.content.trim(),
        remarks: input.remarks.trim(),
        tag: input.tag.trim(),
        dueDate: input.dueDate.trim(),
        tasks: input.tasks,
        updatedAt: serverTimestamp(),
      });
      elements.boardFeedback.textContent = "Cartão atualizado.";
    } else {
      await addDoc(collection(db, "users", currentUser.uid, "notes"), {
        ...makeNewNote(input, currentUser.uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      elements.boardFeedback.textContent = "Cartão adicionado à coluna Pendente.";
    }
    closeNoteModal();
  } catch {
    setFeedback(elements.noteFeedback, "Não foi possível salvar o cartão. Verifique as regras do Firestore.", "error");
  } finally {
    elements.saveNote.disabled = false;
  }
});

elements.filterQuery.addEventListener("input", renderWorkspace);
elements.filterPriority.addEventListener("change", renderWorkspace);
elements.filterTag.addEventListener("change", renderWorkspace);
elements.filterDate.addEventListener("change", renderWorkspace);
elements.clearFilters.addEventListener("click", () => {
  elements.filterQuery.value = "";
  elements.filterPriority.value = "all";
  elements.filterTag.value = "all";
  elements.filterDate.value = "all";
  renderWorkspace();
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  elements.themeToggle.textContent = theme === "dark" ? "☀️ Claro" : "🌙 Escuro";
  elements.themeToggle.setAttribute("aria-label", `Ativar tema ${theme === "dark" ? "claro" : "escuro"}`);
}

const savedTheme = localStorage.getItem("notas-kanban-theme");
applyTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
elements.themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("notas-kanban-theme", theme);
  applyTheme(theme);
});

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  elements.authView.hidden = Boolean(user);
  elements.appView.hidden = !user;
  elements.userBadge.hidden = !user;
  elements.logout.hidden = !user;

  if (user) {
    setFeedback(elements.authFeedback, "");
    elements.userEmail.textContent = user.email;
    subscribeToNotes(user);
  } else {
    unsubscribeNotes?.();
    unsubscribeNotes = null;
    notes = [];
    syncTagOptions();
    renderWorkspace();
    closeNoteModal();
    authMode = "login";
    elements.authForm.reset();
    updateAuthMode();
  }
});