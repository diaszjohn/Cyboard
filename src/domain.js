export const NOTE_STATUSES = ["pendente", "desenvolvimento", "concluido"];

export const STATUS_LABELS = Object.freeze({
  pendente: "Pendente",
  desenvolvimento: "Em Andamento",
  concluido: "Concluído",
});

export const PRIORITY_LEVELS = ["baixa", "media", "alta", "critica"];

export const PRIORITY_LABELS = Object.freeze({
  baixa: "Baixa",
  media: "Média",
  alta: "Urgente",
  critica: "Crítica",
});

export function normalizeTasks(tasks) {
  if (!Array.isArray(tasks)) return [];
  return tasks
    .filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0)
    .slice(0, 30)
    .map((item) => ({
      text: item.text.trim().slice(0, 120),
      done: Boolean(item.done),
    }));
}

export function validateNoteInput({
  title = "",
  content = "",
  tag = "",
  dueDate = "",
  priority = "media",
  remarks = "",
  tasks = [],
}) {
  const cleanTitle = title.trim();
  const cleanContent = content.trim();
  const cleanTag = tag.trim();
  const cleanDate = dueDate.trim();
  const cleanRemarks = remarks.trim();

  if (!cleanTitle) {
    return { valid: false, message: "Informe um título para o cartão." };
  }
  if (cleanTitle.length > 80) {
    return { valid: false, message: "O título deve ter no máximo 80 caracteres." };
  }
  if (cleanContent.length > 1000) {
    return { valid: false, message: "A descrição deve ter no máximo 1000 caracteres." };
  }
  if (cleanTag.length > 24) {
    return { valid: false, message: "A etiqueta deve ter no máximo 24 caracteres." };
  }
  if (cleanDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return { valid: false, message: "Informe uma data válida." };
  }
  if (!PRIORITY_LEVELS.includes(priority)) {
    return { valid: false, message: "Selecione um grau de necessidade válido." };
  }
  if (cleanRemarks.length > 500) {
    return { valid: false, message: "As ressalvas devem ter no máximo 500 caracteres." };
  }
  if (Array.isArray(tasks) && tasks.length > 30) {
    return { valid: false, message: "Máximo de 30 tarefas por cartão." };
  }
  return { valid: true, message: "" };
}

export function makeNewNote(
  { title, content = "", tag = "", dueDate = "", priority = "media", remarks = "", tasks = [] },
  userId,
  order = Date.now(),
) {
  return {
    title: title.trim(),
    content: content.trim(),
    status: "pendente",
    tag: tag.trim(),
    dueDate: dueDate.trim(),
    priority: PRIORITY_LEVELS.includes(priority) ? priority : "media",
    remarks: remarks.trim(),
    tasks: normalizeTasks(tasks),
    order,
    userId,
  };
}

export function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDueDateState(dueDate, status, today = getTodayISO()) {
  if (!dueDate) return "none";
  if (status !== "concluido" && dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  return "upcoming";
}

export function filterNotes(
  notes,
  { query = "", tag = "all", date = "all", priority = "all" } = {},
  today = getTodayISO(),
) {
  const cleanQuery = query.trim().toLowerCase();
  const cleanTag = tag.trim().toLowerCase();

  return notes.filter((note) => {
    const matchesQuery =
      !cleanQuery ||
      note.title.toLowerCase().includes(cleanQuery) ||
      (note.content && note.content.toLowerCase().includes(cleanQuery)) ||
      (note.remarks && note.remarks.toLowerCase().includes(cleanQuery));

    const noteTag = (note.tag || "").trim().toLowerCase();
    const matchesTag = cleanTag === "all" || noteTag === cleanTag;

    const notePriority = note.priority || "media";
    const matchesPriority = priority === "all" || notePriority === priority;

    let matchesDate = true;
    if (date !== "all") {
      if (date === "none") {
        matchesDate = !note.dueDate;
      } else {
        matchesDate = getDueDateState(note.dueDate, note.status, today) === date;
      }
    }

    return matchesQuery && matchesTag && matchesPriority && matchesDate;
  });
}

export function groupNotesByStatus(notes) {
  const groups = Object.fromEntries(NOTE_STATUSES.map((status) => [status, []]));

  for (const note of notes) {
    if (NOTE_STATUSES.includes(note.status)) {
      groups[note.status].push(note);
    }
  }
  return groups;
}

export function getAdjacentStatus(currentStatus, direction) {
  const index = NOTE_STATUSES.indexOf(currentStatus);
  const nextIndex = index + direction;

  if (index < 0 || nextIndex < 0 || nextIndex >= NOTE_STATUSES.length) {
    return null;
  }
  return NOTE_STATUSES[nextIndex];
}

export function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, month - 1, d);
    cells.push({
      dateISO: toISODate(prevDate),
      dayNumber: d,
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const curDate = new Date(year, month, d);
    cells.push({
      dateISO: toISODate(curDate),
      dayNumber: d,
      inCurrentMonth: true,
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const nextDate = new Date(year, month + 1, nextDay++);
    cells.push({
      dateISO: toISODate(nextDate),
      dayNumber: nextDate.getDate(),
      inCurrentMonth: false,
    });
  }

  return cells;
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}