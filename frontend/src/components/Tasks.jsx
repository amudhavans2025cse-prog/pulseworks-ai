import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import TaskForm from "./TaskForm";
import api from "../api";

const API_PATH = "/api/tasks";
const statusFilters = ["All", "To do", "In progress", "Done"];

const Tasks = () => {
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") ?? "").trim().toLowerCase();
  const [statusFilter, setStatusFilter] = useState("All");
  const [tasks, setTasks] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(API_PATH)
      .then(({ data }) => setTasks(data))
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ??
            "Unable to load tasks. Check that the API server is running."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const closeForm = () => {
    setEditingTask(null);
    setIsFormOpen(false);
  };

  const handleSave = (formData) => {
    setError("");

    const saveRequest = editingTask
      ? api
          .put(
            `${API_PATH}/${editingTask._id}`,
            formData
          )
          .then(({ data }) => {
            const updatedTask = data.task;

            setTasks((currentTasks) =>
              currentTasks.map((task) =>
                task._id === updatedTask._id ? updatedTask : task
              )
            );
          })
      : api.post(API_PATH, formData).then(({ data }) => {
          setTasks((currentTasks) => [...currentTasks, data]);
        });

    return saveRequest
      .then(() => closeForm())
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ??
            requestError.response?.data?.error ??
            "Unable to save the task."
        );
      });
  };

  const handleDelete = (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    setError("");

    return api
      .delete(`${API_PATH}/${task._id}`)
      .then(() => {
        setTasks((currentTasks) =>
          currentTasks.filter((item) => item._id !== task._id)
        );

        if (editingTask?._id === task._id) {
          closeForm();
        }
      })
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ??
            requestError.response?.data?.error ??
            "Unable to delete the task."
        );
      });
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;
    const matchesSearch = [
      task.title,
      task.description,
      task.owner,
      task.status,
    ].some((value) =>
      String(value ?? "").toLowerCase().includes(searchQuery)
    );

    return matchesStatus && matchesSearch;
  });

  const statusClass = {
    "To do": "bg-[#5d6970]",
    "In progress": "bg-[#2d527c]",
    Done: "bg-[#2f865c]",
  };

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-[#203b5e]">Tasks</h1>

        {!isFormOpen && (
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setIsFormOpen(true);
            }}
            className="rounded-lg bg-[#203b5e] px-8 py-4 text-sm font-bold text-white transition-colors hover:bg-[#182f4d]"
          >
            + New Task
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {isFormOpen && (
        <TaskForm
          key={editingTask?._id ?? "new"}
          task={editingTask}
          onSubmit={handleSave}
          onCancel={closeForm}
        />
      )}

      {!isFormOpen && (
        <>
          <div className="mb-8 flex flex-wrap gap-3" aria-label="Filter tasks by status">
            {statusFilters.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-w-[122px] rounded-full border border-[#929db0] px-5 py-2 text-sm transition-colors ${
                  statusFilter === status
                    ? "bg-[#dce5f0] text-[#243b59]"
                    : "bg-[#f0f3f8] text-zinc-800 hover:bg-[#e1e8f1]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-zinc-600">Loading tasks...</p>
          ) : tasks.length > 0 && filteredTasks.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTasks.map((task) => (
                <article
                  key={task._id}
                  className="flex min-h-[158px] flex-col rounded-[10px] border-2 border-[#929db0] bg-white p-4"
                >
                  <Link
                    to={`/tasks/${task._id}`}
                    aria-label={`View details for ${task.title}`}
                    className="group flex flex-1 flex-col rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#203b5e] focus-visible:ring-offset-2"
                  >
                    <h2 className="mb-3 text-base font-semibold text-zinc-900 group-hover:underline">
                      {task.title}
                    </h2>

                    <div className="mb-3 flex flex-wrap gap-2">
                      <span
                        className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                          statusClass[task.status] ?? "bg-[#5d6970]"
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>

                    {task.description && (
                      <p className="mb-3 line-clamp-2 text-sm text-[#65758b]">
                        {task.description}
                      </p>
                    )}

                    <p className="mt-auto text-sm text-[#8290a5]">
                      Owner: {task.owner || "Unassigned"}
                    </p>
                  </Link>

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setIsFormOpen(true);
                      }}
                      className="rounded-md border border-[#929db0] bg-white px-2.5 py-1 text-xs font-medium text-[#315477] transition-colors hover:bg-[#edf1f7]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            !error && (
              <p className="text-sm text-zinc-600">
                {tasks.length > 0 ? "No tasks match these filters." : "No tasks yet."}
              </p>
            )
          )}
        </>
      )}
    </main>
  );
};

export default Tasks;