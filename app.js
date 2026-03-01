// ================= API CONFIG =================

const API_BASE =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? "http://localhost:8005/api/v1"
    : "https://todo-backend-kutt.onrender.com/api/v1";

// =================================================

let todos = [];
let allTodos = [];
let editingId = null;
let pendingDeleteId = null;
let currentFilter = "all";

const todoList = document.getElementById("todoList");
const loadingState = document.getElementById("loadingState");
const emptyState = document.getElementById("emptyState");
const taskCount = document.getElementById("taskCount");
const statusDot = document.getElementById("statusDot");
const titleInput = document.getElementById("titleInput");
const descInput = document.getElementById("descInput");
const submitBtn = document.getElementById("submitBtn");
const submitText = document.getElementById("submitText");
const submitSpinner = document.getElementById("submitSpinner");
const formLabel = document.getElementById("formLabel");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const formError = document.getElementById("formError");
const modal = document.getElementById("modal");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const toast = document.getElementById("toast");

document.addEventListener("DOMContentLoaded", () => {
  fetchTodos();

  titleInput.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      descInput.focus();
    }
  });

  descInput.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  });

  confirmDeleteBtn.addEventListener("click", confirmDelete);

  modal.addEventListener("click", e => {
    if (e.target === modal) closeModal();
  });
});

// ================= API CALL =================

async function api(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await res.json();

  if (!res.ok || !data.success)
    throw new Error(data.message || "Request failed");

  return data;
}

// ================= FETCH TODOS =================

async function fetchTodos() {
  showLoading(true);
  try {
    const data = await api("/todos");
    allTodos = data.data || [];
    setStatus("online");
    applyFilter();
    updateCount();
  } catch {
    setStatus("offline");
    showEmptyState("Server connection failed.");
  } finally {
    showLoading(false);
  }
}

// ================= CREATE / UPDATE =================

async function handleSubmit() {
  const title = titleInput.value.trim();
  const description = descInput.value.trim();

  if (!title || !description) {
    showFormError("All fields required.");
    return;
  }

  hideFormError();
  setSubmitLoading(true);

  try {
    if (editingId) {
      await api(`/updateTodo/${editingId}`, {
        method: "PUT",
        body: JSON.stringify({ title, description }),
      });

      showToast("Task updated!");
      cancelEdit(false);
    } else {
      await api("/createTodo", {
        method: "POST",
        body: JSON.stringify({ title, description }),
      });

      showToast("Task added!");
      clearForm();
    }

    await fetchTodos();
  } catch (err) {
    showFormError(err.message);
  } finally {
    setSubmitLoading(false);
  }
}

// ================= EDIT =================

function startEdit(todo) {
  editingId = todo._id;
  titleInput.value = todo.title;
  descInput.value = todo.description;

  formLabel.textContent = "Edit Task";
  submitText.textContent = "Save Changes";
  cancelEditBtn.classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function cancelEdit(clearInputs = true) {
  editingId = null;

  if (clearInputs) clearForm();

  formLabel.textContent = "New Task";
  submitText.textContent = "Add Task";
  cancelEditBtn.classList.add("hidden");
}

// ================= DELETE =================

function startDelete(id) {
  pendingDeleteId = id;
  modal.classList.remove("hidden");
}

async function confirmDelete() {
  if (!pendingDeleteId) return;

  try {
    await api(`/deleteTodo/${pendingDeleteId}`, {
      method: "DELETE",
    });

    showToast("Task deleted");
    closeModal();
    await fetchTodos();
  } catch {
    showToast("Delete failed", "error");
  }

  pendingDeleteId = null;
}

function closeModal() {
  modal.classList.add("hidden");
}

// ================= UI =================

function renderTodos() {
  todoList.innerHTML = "";

  if (!allTodos.length) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  allTodos.forEach((todo, i) => {
    const card = document.createElement("div");

    card.className = "todo-card";

    card.innerHTML = `
      <div>${i + 1}</div>
      <h3>${todo.title}</h3>
      <p>${todo.description}</p>
      <button onclick='startEdit(${JSON.stringify(todo)})'>Edit</button>
      <button onclick="startDelete('${todo._id}')">Delete</button>
    `;

    todoList.appendChild(card);
  });
}

function applyFilter() {
  todos = [...allTodos];
  renderTodos();
}

function clearForm() {
  titleInput.value = "";
  descInput.value = "";
}

function setSubmitLoading(v) {
  submitBtn.disabled = v;
}

function showLoading(v) {
  loadingState.classList.toggle("hidden", !v);
}

function showEmptyState(msg) {
  emptyState.textContent = msg;
}

function showFormError(msg) {
  formError.textContent = msg;
  formError.classList.remove("hidden");
}

function hideFormError() {
  formError.classList.add("hidden");
}

function setStatus(status) {
  statusDot.className = `status-indicator ${status}`;
}

function updateCount() {
  taskCount.textContent = `${allTodos.length} tasks`;
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}