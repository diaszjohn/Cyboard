import { getAdjacentStatus, getDueDateState, PRIORITY_LABELS, STATUS_LABELS } from "./domain.js";

function actionButton(label, action, className = "button button--ghost") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

function formatDateBR(isoDate) {
  return isoDate.split("-").reverse().join("/");
}

export function createNoteCard(note, handlers = {}) {
  const priority = note.priority || "media";
  const tasks = Array.isArray(note.tasks) ? note.tasks : [];

  const card = document.createElement("article");
  card.className = `note-card note-card--priority-${priority}`;
  card.draggable = true;
  card.dataset.noteId = note.id;
  card.dataset.status = note.status;
  card.dataset.priority = priority;
  card.tabIndex = 0;

  const ariaParts = [
    `${note.title}.`,
    `Nível ${PRIORITY_LABELS[priority]}.`,
    `Coluna ${STATUS_LABELS[note.status]}.`,
  ];
  if (note.tag) ariaParts.push(`Etiqueta ${note.tag}.`);
  if (note.dueDate) ariaParts.push(`Prazo ${formatDateBR(note.dueDate)}.`);
  if (note.remarks) ariaParts.push(`Ressalva: ${note.remarks}.`);
  card.setAttribute("aria-label", ariaParts.join(" "));

  // 1. Badges superiores (Nível de perigo, Etiqueta e Data)
  const meta = document.createElement("div");
  meta.className = "note-card__meta";

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `note-badge note-badge--priority-${priority}`;
  priorityBadge.textContent = PRIORITY_LABELS[priority];
  meta.append(priorityBadge);

  if (note.tag) {
    const tagBadge = document.createElement("span");
    tagBadge.className = "note-badge note-badge--tag";
    tagBadge.textContent = note.tag;
    meta.append(tagBadge);
  }

  if (note.dueDate) {
    const state = getDueDateState(note.dueDate, note.status);
    const dateBadge = document.createElement("span");
    dateBadge.className = `note-badge note-badge--date note-badge--${state}`;
    const suffix = state === "overdue" ? " • Atrasada" : state === "today" ? " • Hoje" : "";
    dateBadge.textContent = `${formatDateBR(note.dueDate)}${suffix}`;
    meta.append(dateBadge);
  }

  card.append(meta);

  // 2. Título e Descrição
  const title = document.createElement("h3");
  title.textContent = note.title;
  card.append(title);

  if (note.content) {
    const content = document.createElement("p");
    content.className = "note-card__desc";
    content.textContent = note.content;
    card.append(content);
  }

  // 3. Ressalvas / Observações em destaque
  if (note.remarks) {
    const remarkBox = document.createElement("div");
    remarkBox.className = "note-card__remark";
    const remarkLabel = document.createElement("strong");
    remarkLabel.textContent = "Ressalva: ";
    const remarkText = document.createElement("span");
    remarkText.textContent = note.remarks;
    remarkBox.append(remarkLabel, remarkText);
    card.append(remarkBox);
  }

  // 4. Checklist de Tarefas Interativo dentro do Card
  if (tasks.length > 0) {
    const completedCount = tasks.filter((t) => t.done).length;
    const percent = Math.round((completedCount / tasks.length) * 100);

    const tasksSection = document.createElement("div");
    tasksSection.className = "note-card__tasks";

    const progressHeader = document.createElement("div");
    progressHeader.className = "tasks-progress-header";
    progressHeader.innerHTML = `<span>Tarefas</span><strong>${completedCount}/${tasks.length}</strong>`;

    const progressBar = document.createElement("div");
    progressBar.className = "tasks-progress-bar";
    const progressFill = document.createElement("div");
    progressFill.className = "tasks-progress-fill";
    progressFill.style.width = `${percent}%`;
    if (completedCount === tasks.length) progressFill.classList.add("is-complete");
    progressBar.append(progressFill);

    const taskList = document.createElement("ul");
    taskList.className = "card-task-list";

    tasks.forEach((task, index) => {
      const li = document.createElement("li");
      li.className = task.done ? "card-task-item is-done" : "card-task-item";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = Boolean(task.done);
      checkbox.ariaLabel = `Concluir tarefa: ${task.text}`;
      checkbox.addEventListener("click", (e) => e.stopPropagation());
      checkbox.addEventListener("change", () => {
        handlers.onToggleTask?.(note, index, checkbox.checked);
      });

      const span = document.createElement("span");
      span.textContent = task.text;

      li.append(checkbox, span);
      taskList.append(li);
    });

    tasksSection.append(progressHeader, progressBar, taskList);
    card.append(tasksSection);
  }

  // 5. Barra inferior (Setas de coluna + Editar/Excluir)
  const footer = document.createElement("div");
  footer.className = "note-card__move";

  const arrows = document.createElement("div");
  arrows.className = "note-card__arrows";

  const leftStatus = getAdjacentStatus(note.status, -1);
  const left = actionButton("←", "left", "button button--icon");
  left.title = leftStatus ? `Mover para ${STATUS_LABELS[leftStatus]}` : "Primeira coluna";
  left.setAttribute("aria-label", left.title);
  left.disabled = !leftStatus;
  left.addEventListener("click", () => leftStatus && handlers.onMove?.(note, leftStatus));

  const rightStatus = getAdjacentStatus(note.status, 1);
  const right = actionButton("→", "right", "button button--icon");
  right.title = rightStatus ? `Mover para ${STATUS_LABELS[rightStatus]}` : "Última coluna";
  right.setAttribute("aria-label", right.title);
  right.disabled = !rightStatus;
  right.addEventListener("click", () => rightStatus && handlers.onMove?.(note, rightStatus));

  arrows.append(left, right);

  const cardActions = document.createElement("div");
  cardActions.className = "note-card__actions";
  const edit = actionButton("Editar", "edit", "button button--ghost");
  edit.addEventListener("click", () => handlers.onEdit?.(note));
  const remove = actionButton("Excluir", "delete", "button button--danger-ghost");
  remove.addEventListener("click", () => handlers.onDelete?.(note));
  cardActions.append(edit, remove);

  footer.append(arrows, cardActions);
  card.append(footer);

  card.addEventListener("dragstart", (event) => handlers.onDragStart?.(event, note));
  return card;
}