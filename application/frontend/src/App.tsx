
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  ListTodo,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X
} from "lucide-react";

import type { Priority, Task, TaskInput, TaskStatus } from "./types";
import "./App.css";

const API_URL = "/api/tasks";

const emptyForm: TaskInput = {
  title: "",
  description: "",
  priority: "Medium",
  status: "To Do",
  due_date: null
};

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<TaskInput>(emptyForm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to retrieve tasks");
      }

      const data: Task[] = await response.json();
      setTasks(data);
    } catch {
      setError("Unable to connect to TaskFlow API. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const stats = useMemo(() => ({
    total: tasks.length,
    completed: tasks.filter(t => t.status === "Completed").length,
    progress: tasks.filter(t => t.status === "In Progress").length,
    pending: tasks.filter(t => t.status === "To Do").length
  }), [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        (task.description ?? "").toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" || task.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [tasks, search, filter]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(task: Task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      status: task.status,
      due_date: task.due_date
        ? task.due_date.slice(0, 10)
        : null
    });
    setShowForm(true);
  }

  async function saveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const payload = {
      ...form,
      due_date: form.due_date
        ? `${form.due_date}T00:00:00`
        : null
    };

    try {
      const response = await fetch(
        editingId === null ? API_URL : `${API_URL}/${editingId}`,
        {
          method: editingId === null ? "POST" : "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail?.[0]?.msg ?? data.detail ?? "Unable to save task");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save task");
    }
  }

  async function deleteTask(id: number) {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Unable to delete task");
      }

      await loadTasks();
    } catch {
      setError("Could not delete the selected task.");
    }
  }

  async function changeStatus(task: Task, status: TaskStatus) {
    try {
      const response = await fetch(`${API_URL}/${task.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      if (!response.ok) {
        throw new Error("Unable to update status");
      }

      await loadTasks();
    } catch {
      setError("Could not update task status.");
    }
  }

  function updateField<K extends keyof TaskInput>(
    key: K,
    value: TaskInput[K]
  ) {
    setForm(previous => ({
      ...previous,
      [key]: value
    }));
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ListTodo size={23} />
          </div>
          <span>TaskFlow</span>
        </div>

        <div className="nav-section">
          <p className="nav-heading">WORKSPACE</p>

          <div className="nav-item active">
            <ClipboardList size={19} />
            <span>My Tasks</span>
          </div>

          <div className="nav-item">
            <CalendarDays size={19} />
            <span>Schedule</span>
          </div>

          <div className="nav-item">
            <Activity size={19} />
            <span>Activity</span>
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">TF</div>
            <div>
              <strong>TaskFlow User</strong>
              <small>Personal Workspace</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / My Tasks</span>
            <h1>Task Dashboard</h1>
            <p className="subtitle">
              Organize your work and keep everything moving.
            </p>
          </div>

          <button className="primary-button" onClick={openCreateForm}>
            <Plus size={18} />
            Create Task
          </button>
        </header>

        <section className="stats-grid">
          <StatCard
            label="Total Tasks"
            value={stats.total}
            icon={<ClipboardList />}
            color="blue"
          />

          <StatCard
            label="In Progress"
            value={stats.progress}
            icon={<Clock3 />}
            color="orange"
          />

          <StatCard
            label="Completed"
            value={stats.completed}
            icon={<CheckCircle2 />}
            color="green"
          />

          <StatCard
            label="To Do"
            value={stats.pending}
            icon={<Circle />}
            color="purple"
          />
        </section>

        <section className="task-panel">
          <div className="panel-header">
            <div>
              <h2>My Tasks</h2>
              <p>Manage and track your activities.</p>
            </div>

            <button
              className="icon-button"
              onClick={() => void loadTasks()}
              title="Refresh tasks"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tasks..."
              />
            </div>

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option>All</option>
              <option>To Do</option>
              <option>In Progress</option>
              <option>Completed</option>
            </select>
          </div>

          {error && (
            <div className="error-message">
              {error}
              <button onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="empty-state">Loading tasks...</div>
          ) : filteredTasks.length === 0 ? (
            <div className="empty-state">
              <ClipboardList size={40} />
              <h3>No tasks found</h3>
              <p>Create a new task to get started.</p>
              <button className="primary-button" onClick={openCreateForm}>
                <Plus size={17} />
                Create your first task
              </button>
            </div>
          ) : (
            <div className="task-list">
              {filteredTasks.map(task => (
                <article className="task-card" key={task.id}>
                  <div className="task-main">
                    <div className="task-title-row">
                      <h3>{task.title}</h3>
                      <span className={`priority ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </div>

                    <p className="task-description">
                      {task.description || "No description provided."}
                    </p>

                    <div className="task-meta">
                      <span>
                        <CalendarDays size={14} />
                        {task.due_date
                          ? new Date(task.due_date).toLocaleDateString()
                          : "No due date"}
                      </span>
                      <span>Task #{task.id}</span>
                    </div>
                  </div>

                  <div className="task-actions">
                    <select
                      className="status-select"
                      value={task.status}
                      onChange={e =>
                        void changeStatus(task, e.target.value as TaskStatus)
                      }
                    >
                      <option>To Do</option>
                      <option>In Progress</option>
                      <option>Completed</option>
                    </select>

                    <button
                      className="icon-button"
                      onClick={() => openEditForm(task)}
                      title="Edit task"
                    >
                      Edit
                    </button>

                    <button
                      className="icon-button delete-button"
                      onClick={() => void deleteTask(task.id)}
                      title="Delete task"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {showForm && (
        <div className="modal-backdrop">
          <form className="task-modal" onSubmit={saveTask}>
            <div className="modal-header">
              <div>
                <h2>{editingId === null ? "Create New Task" : "Edit Task"}</h2>
                <p>Enter the task details below.</p>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Task Title *
              <input
                required
                maxLength={200}
                value={form.title}
                onChange={e => updateField("title", e.target.value)}
                placeholder="Enter task title"
              />
            </label>

            <label>
              Description
              <textarea
                rows={4}
                value={form.description}
                onChange={e => updateField("description", e.target.value)}
                placeholder="Describe your task..."
              />
            </label>

            <div className="form-row">
              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={e =>
                    updateField("priority", e.target.value as Priority)
                  }
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>

              <label>
                Status
                <select
                  value={form.status}
                  onChange={e =>
                    updateField("status", e.target.value as TaskStatus)
                  }
                >
                  <option>To Do</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </label>
            </div>

            <label>
              Due Date
              <input
                type="date"
                value={form.due_date ?? ""}
                onChange={e =>
                  updateField("due_date", e.target.value || null)
                }
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button type="submit" className="primary-button">
                {editingId === null ? "Create Task" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

function StatCard({ label, value, icon, color }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div>
        <p>{label}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}

export default App;
