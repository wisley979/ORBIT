
const STORAGE_TASKS = "orbit_tasks_v2";
const STORAGE_NOTES = "orbit_notes_v2";

let tasks = JSON.parse(localStorage.getItem(STORAGE_TASKS) || "[]");
let notes = JSON.parse(localStorage.getItem(STORAGE_NOTES) || "[]");

const $ = id => document.getElementById(id);

function saveData() {
  try {
    localStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks));
    localStorage.setItem(STORAGE_NOTES, JSON.stringify(notes));
  } catch (error) {
    alert("O armazenamento está cheio. Tente remover algumas imagens ou anotações.");
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatDate(date) {
  if (!date) return "Sem data";
  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function todayString() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

// NAVEGAÇÃO ENTRE PÁGINAS

const pageNames = {
  inicio: "Início",
  tarefas: "Minhas tarefas",
  anotacoes: "Anotações",
  agenda: "Agenda"
};

function irPara(page) {
  document.querySelectorAll(".page").forEach(element => {
    element.classList.remove("active");
  });

  document.querySelectorAll(".nav-item").forEach(element => {
    element.classList.remove("active");
  });

  $(`page-${page}`).classList.add("active");

  document.querySelector(`[data-page="${page}"]`).classList.add("active");

  $("pageTitle").textContent = pageNames[page];

  if (page === "inicio") atualizarInicio();
  if (page === "tarefas") mostrarTarefas();
  if (page === "anotacoes") mostrarNotas();
  if (page === "agenda") mostrarAgenda();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => irPara(button.dataset.page));
});

$("today").textContent = new Date().toLocaleDateString("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

// MODAIS

function abrirTarefa(id = null) {
  $("taskForm").reset();
  $("taskId").value = "";
  $("taskModalTitle").textContent = "Nova tarefa";

  if (id !== null) {
    const task = tasks.find(item => item.id === id);
    if (!task) return;

    $("taskId").value = task.id;
    $("taskName").value = task.name;
    $("taskSubject").value = task.subject;
    $("taskType").value = task.type;
    $("taskPriority").value = task.priority;
    $("taskDate").value = task.date;
    $("taskTime").value = task.time || "";
    $("taskSituation").value = task.status;
    $("taskDescription").value = task.description || "";

    $("taskModalTitle").textContent = "Editar tarefa";
  } else {
    $("taskDate").value = todayString();
  }

  $("taskModal").classList.remove("hidden");
}

function abrirNota(id = null) {
  $("noteForm").reset();
  $("noteId").value = "";
  $("noteModalTitle").textContent = "Nova anotação";

  if (id !== null) {
    const note = notes.find(item => item.id === id);
    if (!note) return;

    $("noteId").value = note.id;
    $("noteTitle").value = note.title;
    $("noteSubject").value = note.subject;
    $("noteContent").value = note.content;

    $("noteModalTitle").textContent = "Editar anotação";
  }

  $("noteModal").classList.remove("hidden");
}

function fecharModal(id) {
  $(id).classList.add("hidden");
}

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) fecharModal(modal.id);
  });
});

// CADASTRO E EDIÇÃO DE TAREFAS

$("taskForm").addEventListener("submit", event => {
  event.preventDefault();

  const id = $("taskId").value;

  const task = {
    id: id ? Number(id) : Date.now(),
    name: $("taskName").value.trim(),
    subject: $("taskSubject").value.trim() || "Sem matéria",
    type: $("taskType").value,
    priority: $("taskPriority").value,
    date: $("taskDate").value,
    time: $("taskTime").value,
    status: $("taskSituation").value,
    description: $("taskDescription").value.trim()
  };

  if (id) {
    tasks = tasks.map(item => item.id === Number(id) ? task : item);
  } else {
    tasks.push(task);
  }

  tasks.sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time)
  );

  saveData();
  fecharModal("taskModal");
  atualizarTudo();
  irPara("tarefas");
});

function editarTarefa(id) {
  abrirTarefa(id);
}

function excluirTarefa(id) {
  if (!confirm("Deseja realmente excluir esta tarefa?")) return;

  tasks = tasks.filter(task => task.id !== id);
  saveData();
  atualizarTudo();
}

function mudarSituacao(id, status) {
  tasks = tasks.map(task =>
    task.id === id ? { ...task, status } : task
  );

  saveData();
  atualizarTudo();
}

// TABELA DE TAREFAS

function mostrarTarefas() {
  const busca = $("searchTasks").value.toLowerCase();
  const status = $("filterStatus").value;
  const tipo = $("filterType").value;

  const filtradas = tasks.filter(task => {
    const correspondeBusca =
      task.name.toLowerCase().includes(busca) ||
      task.subject.toLowerCase().includes(busca);

    const correspondeStatus =
      status === "Todas" || task.status === status;

    const correspondeTipo =
      tipo === "Todos" || task.type === tipo;

    return correspondeBusca && correspondeStatus && correspondeTipo;
  });

  const tbody = $("taskTable");

  if (!filtradas.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-state">Nenhuma tarefa encontrada.</div>
        </td>
      </tr>`;
  } else {
    tbody.innerHTML = filtradas.map(task => {
      const statusClass = {
        "Pendente": "status-pendente",
        "Em andamento": "status-andamento",
        "Concluída": "status-concluida"
      }[task.status];

      const priorityClass = {
        "Alta": "priority-alta",
        "Média": "priority-media",
        "Baixa": "priority-baixa"
      }[task.priority];

      return `
        <tr>
          <td>
            <span class="task-name">${escapeHTML(task.name)}</span>
            <span class="task-sub">${escapeHTML(task.description || "Sem descrição")}</span>
          </td>
          <td>${escapeHTML(task.subject)}</td>
          <td>${escapeHTML(task.type)}</td>
          <td>${formatDate(task.date)}${task.time ? `<span class="task-sub">${escapeHTML(task.time)}</span>` : ""}</td>
          <td><span class="pill ${priorityClass}">${escapeHTML(task.priority)}</span></td>
          <td>
            <select class="status-select" onchange="mudarSituacao(${task.id}, this.value)">
              ${["Pendente", "Em andamento", "Concluída"].map(option =>
                `<option ${task.status === option ? "selected" : ""}>${option}</option>`
              ).join("")}
            </select>
          </td>
          <td>
            <div class="action-group">
              <button class="action-btn" onclick="editarTarefa(${task.id})">Editar</button>
              <button class="action-btn delete" onclick="excluirTarefa(${task.id})">Excluir</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  $("taskCount").textContent =
    `${filtradas.length} de ${tasks.length} tarefa(s)`;
}

$("searchTasks").addEventListener("input", mostrarTarefas);
$("filterStatus").addEventListener("change", mostrarTarefas);
$("filterType").addEventListener("change", mostrarTarefas);

// ANOTAÇÕES

$("noteForm").addEventListener("submit", event => {
  event.preventDefault();

  const id = $("noteId").value;
  const existing = notes.find(note => note.id === Number(id));
  const file = $("noteImage").files[0];

  const note = {
    id: id ? Number(id) : Date.now(),
    title: $("noteTitle").value.trim(),
    subject: $("noteSubject").value.trim() || "Geral",
    content: $("noteContent").value.trim(),
    image: existing?.image || ""
  };

  function finishNote() {
    if (id) {
      notes = notes.map(item => item.id === Number(id) ? note : item);
    } else {
      notes.unshift(note);
    }

    saveData();
    fecharModal("noteModal");
    atualizarTudo();
    irPara("anotacoes");
  }

  if (file) {
    if (file.size > 1500000) {
      alert("Escolha uma imagem de até 1,5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = event => {
      note.image = event.target.result;
      finishNote();
    };

    reader.readAsDataURL(file);
  } else {
    finishNote();
  }
});

function mostrarNotas() {
  const busca = $("searchNotes").value.toLowerCase();

  const filtradas = notes.filter(note =>
    note.title.toLowerCase().includes(busca) ||
    note.subject.toLowerCase().includes(busca) ||
    note.content.toLowerCase().includes(busca)
  );

  if (!filtradas.length) {
    $("notesGrid").innerHTML = `
      <div class="empty-state">
        Nenhuma anotação encontrada. Clique em "Nova anotação" para começar.
      </div>`;
    return;
  }

  $("notesGrid").innerHTML = filtradas.map(note => `
    <article class="note-card">
      <span class="note-tag">${escapeHTML(note.subject)}</span>
      <h3>${escapeHTML(note.title)}</h3>
      <p>${escapeHTML(note.content)}</p>
      ${note.image ? `<img src="${note.image}" alt="Imagem da anotação">` : ""}
      <div class="note-actions">
        <button class="action-btn" onclick="abrirNota(${note.id})">Editar</button>
        <button class="action-btn delete" onclick="excluirNota(${note.id})">Excluir</button>
      </div>
    </article>
  `).join("");
}

$("searchNotes").addEventListener("input", mostrarNotas);

function excluirNota(id) {
  if (!confirm("Deseja excluir esta anotação?")) return;

  notes = notes.filter(note => note.id !== id);
  saveData();
  atualizarTudo();
}

// AGENDA

function mostrarAgenda() {
  const data = $("agendaDate").value || todayString();
  const doDia = tasks.filter(task => task.date === data);

  if (!doDia.length) {
    $("agendaList").innerHTML = `
      <div class="empty-state">
        Nenhuma tarefa cadastrada para ${formatDate(data)}.
      </div>`;
    return;
  }

  $("agendaList").innerHTML = doDia.map(task => `
    <div class="agenda-day">
      <div>
        <strong>${escapeHTML(task.name)}</strong>
        <small>${escapeHTML(task.subject)} • ${escapeHTML(task.type)} • ${task.time || "Sem horário"}</small>
      </div>
      <span class="pill ${
        task.status === "Concluída" ? "status-concluida" :
        task.status === "Em andamento" ? "status-andamento" :
        "status-pendente"
      }">${escapeHTML(task.status)}</span>
    </div>
  `).join("");
}

$("agendaDate").value = todayString();
$("agendaDate").addEventListener("change", mostrarAgenda);

// PAINEL INICIAL

function atualizarInicio() {
  const total = tasks.length;
  const done = tasks.filter(task => task.status === "Concluída").length;
  const pending = tasks.filter(task => task.status !== "Concluída").length;
  const progress = total ? Math.round(done / total * 100) : 0;

  $("statTotal").textContent = total;
  $("statPending").textContent = pending;
  $("statDone").textContent = done;
  $("statNotes").textContent = notes.length;

  $("progressNumber").textContent = `${progress}%`;
  $("progressBar").style.width = `${progress}%`;
  $("progressCaption").textContent = total
    ? `${done} de ${total} tarefas concluídas.`
    : "Cadastre tarefas para acompanhar seu progresso.";

  const proximas = tasks
    .filter(task => task.status !== "Concluída")
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  if (!proximas.length) {
    $("homeTasks").innerHTML =
      '<div class="empty-state">Você não tem tarefas pendentes.</div>';
    return;
  }

  $("homeTasks").innerHTML = proximas.map(task => `
    <div class="home-task">
      <div>
        <strong>${escapeHTML(task.name)}</strong>
        <small>${escapeHTML(task.subject)} • ${formatDate(task.date)}</small>
      </div>
      <span class="pill ${
        task.priority === "Alta" ? "priority-alta" :
        task.priority === "Média" ? "priority-media" :
        "priority-baixa"
      }">${escapeHTML(task.priority)}</span>
    </div>
  `).join("");
}

function atualizarTudo() {
  mostrarTarefas();
  mostrarNotas();
  mostrarAgenda();
  atualizarInicio();
}

// INICIALIZAÇÃO

// MODO CLARO E ESCURO

function aplicarTema(escuro) {
  document.body.classList.toggle("dark-theme", escuro);

  const icon = $("themeIcon");
  const label = $("themeLabel");
  const button = $("themeToggle");

  if (escuro) {
    icon.textContent = "☀️";
    label.textContent = "Modo claro";
    button.title = "Ativar modo claro";
    button.setAttribute("aria-label", "Ativar modo claro");
  } else {
    icon.textContent = "🌙";
    label.textContent = "Modo escuro";
    button.title = "Ativar modo escuro";
    button.setAttribute("aria-label", "Ativar modo escuro");
  }

  localStorage.setItem("orbit_theme", escuro ? "escuro" : "claro");
}

// Recuperar o último tema escolhido
const temaSalvo = localStorage.getItem("orbit_theme");

aplicarTema(temaSalvo === "escuro");

// Alternar entre os temas
$("themeToggle").addEventListener("click", () => {
  const estaEscuro = document.body.classList.contains("dark-theme");
  aplicarTema(!estaEscuro);
});

atualizarTudo();
