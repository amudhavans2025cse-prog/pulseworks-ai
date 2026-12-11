import { useEffect, useState } from "react";
import { Link } from "react-router";
import api, { API_URL } from "../api";

const Workspaces = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(
    () => localStorage.getItem("workspaceId") ?? ""
  );
  const [workspace, setWorkspace] = useState(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/workspace")
      .then(({ data }) => {
        if (!active) return;
        setWorkspaces(data);
        const savedId = localStorage.getItem("workspaceId");
        const initialWorkspace =
          data.find((item) => item._id === savedId) ?? data[0];
        if (initialWorkspace) {
          setSelectedWorkspaceId(initialWorkspace._id);
        } else {
          localStorage.removeItem("workspaceId");
          setSelectedWorkspaceId("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ??
              "Unable to load workspaces."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedWorkspaceId) {
      return undefined;
    }

    localStorage.setItem("workspaceId", selectedWorkspaceId);
    let active = true;
    api
      .get(`/api/workspace/${selectedWorkspaceId}`)
      .then(({ data }) => {
        if (active) setWorkspace(data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ??
              "Unable to load workspace details."
          );
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWorkspaceId]);

  useEffect(() => {
    if (!selectedWorkspaceId) return undefined;

    let active = true;
    let socket;
    import("socket.io-client")
      .then(({ io }) => {
        if (!active) return;
        socket = io(API_URL === "/" ? undefined : API_URL, {
          auth: { token: localStorage.getItem("token") },
        });
        socket.on("connect", () => {
          socket.emit("workspace:join", selectedWorkspaceId, (result) => {
            if (!result?.ok) {
              setError(result?.message ?? "Unable to join live workspace updates.");
            }
          });
        });
        socket.on("connect_error", () => {
          setError("Live workspace updates are unavailable.");
        });
        socket.on("workspace:member-added", ({ member }) => {
          setWorkspace((current) => {
            if (!current || current.members.some((item) => item._id === member._id)) {
              return current;
            }
            return { ...current, members: [...current.members, member] };
          });
        });
        socket.on("workspace:invited", ({ workspaceId }) => {
          api
            .get("/api/workspace")
            .then(({ data }) => {
              setWorkspaces(data);
              if (workspaceId === selectedWorkspaceId) {
                return api
                  .get(`/api/workspace/${workspaceId}`)
                  .then(({ data: details }) => setWorkspace(details));
              }
              return undefined;
            })
            .catch((requestError) => {
              setError(
                requestError.response?.data?.message ??
                  "Unable to refresh your workspaces."
              );
            });
        });
      })
      .catch(() => {
        if (active) {
          setError("Unable to load live workspace updates.");
        }
      });

    return () => {
      active = false;
      socket?.disconnect();
    };
  }, [selectedWorkspaceId]);

  const handleCreateWorkspace = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsCreating(true);
    try {
      const { data } = await api.post("/api/workspace", {
        name: workspaceName,
      });
      setWorkspaceName("");
      setWorkspaces((current) => [...current, data.workspace]);
      setSelectedWorkspaceId(data.workspace._id);
      setNotice("Workspace created. You are its admin.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to create workspace."
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    if (!selectedWorkspaceId) return;
    setError("");
    setNotice("");
    setIsInviting(true);
    try {
      const { data } = await api.post(
        `/api/workspace/${selectedWorkspaceId}/members`,
        { email: inviteEmail }
      );
      setInviteEmail("");
      setWorkspace((current) =>
        current &&
        !current.members.some((member) => member._id === data.member._id)
          ? { ...current, members: [...current.members, data.member] }
          : current
      );
      setNotice(`${data.member.name} joined the workspace.`);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to add this member."
      );
    } finally {
      setIsInviting(false);
    }
  };

  const selectWorkspace = (workspaceId) => {
    setSelectedWorkspaceId(workspaceId);
    setWorkspace(null);
    setError("");
    setNotice("");
  };

  return (
    <main className="mx-auto max-w-6xl px-8 py-8 max-sm:px-4">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#203b5e]">Workspaces</h1>
          <p className="mt-2 text-sm text-[#65758b]">
            Share tasks with the people in each workspace.
          </p>
        </div>
        <Link
          to={selectedWorkspaceId ? `/tasks?workspace=${selectedWorkspaceId}` : "/tasks"}
          className="rounded-lg bg-[#203b5e] px-5 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#182f4d]"
        >
          View workspace tasks
        </Link>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-4 rounded-lg bg-[#edf6f1] p-3 text-sm text-[#286344]" role="status">
          {notice}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.6fr)]">
        <section className="rounded-xl border border-[#cbd4e1] bg-[#f7f9fc] p-5" aria-labelledby="workspace-list-heading">
          <h2 id="workspace-list-heading" className="mb-4 text-base font-semibold text-[#203b5e]">
            Your workspaces
          </h2>
          {loading ? (
            <p className="text-sm text-[#65758b]">Loading workspaces...</p>
          ) : workspaces.length ? (
            <div className="grid gap-2">
              {workspaces.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => selectWorkspace(item._id)}
                  aria-pressed={selectedWorkspaceId === item._id}
                  className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                    selectedWorkspaceId === item._id
                      ? "border-[#203b5e] bg-[#e5ecf5] font-semibold text-[#203b5e]"
                      : "border-[#d5dce7] bg-white text-[#46566d] hover:bg-[#f0f3f8]"
                  }`}
                >
                  <span className="block">{item.name}</span>
                  <span className="mt-1 block text-xs font-normal text-[#65758b]">
                    {item.role === "admin" ? "Admin" : "Member"}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm leading-6 text-[#65758b]">
              Create a workspace to start sharing tasks with your team.
            </p>
          )}

          <form onSubmit={handleCreateWorkspace} className="mt-6 border-t border-[#d5dce7] pt-5">
            <label htmlFor="workspace-name" className="mb-2 block text-sm font-semibold text-[#203b5e]">
              Create a workspace
            </label>
            <input
              id="workspace-name"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              required
              maxLength={80}
              placeholder="Workspace name"
              className="min-h-11 w-full rounded-md border border-[#929db0] bg-white px-3 text-sm text-[#242424] placeholder:text-[#65758b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
            />
            <button
              type="submit"
              disabled={isCreating}
              className="mt-3 min-h-11 w-full rounded-lg bg-[#203b5e] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCreating ? "Creating..." : "Create workspace"}
            </button>
          </form>
        </section>

        <section className="min-w-0 rounded-xl border border-[#cbd4e1] bg-white p-5 sm:p-7" aria-labelledby="workspace-detail-heading">
          {!workspace ? (
            <div className="py-8 text-center">
              <h2 id="workspace-detail-heading" className="text-lg font-semibold text-[#203b5e]">
                Choose a workspace
              </h2>
              <p className="mt-2 text-sm text-[#65758b]">
                Workspace members can create and manage shared tasks.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="workspace-detail-heading" className="text-xl font-semibold text-[#203b5e]">
                    {workspace.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#65758b]">
                    {workspace.members.length} {workspace.members.length === 1 ? "member" : "members"}
                  </p>
                </div>
              </div>

              {workspace.role === "admin" && (
                <form onSubmit={handleInvite} className="mt-6 rounded-lg bg-[#f7f9fc] p-4">
                  <label htmlFor="invite-email" className="mb-2 block text-sm font-semibold text-[#203b5e]">
                    Invite an existing user
                  </label>
                  <div className="flex gap-2 max-sm:flex-col">
                    <input
                      id="invite-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(event) => setInviteEmail(event.target.value)}
                      required
                      placeholder="name@example.com"
                      className="min-h-11 min-w-0 flex-1 rounded-md border border-[#929db0] bg-white px-3 text-sm text-[#242424] placeholder:text-[#65758b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#203b5e]"
                    />
                    <button
                      type="submit"
                      disabled={isInviting}
                      className="min-h-11 rounded-lg bg-[#203b5e] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#182f4d] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isInviting ? "Adding..." : "Add member"}
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-7">
                <h3 className="mb-3 text-sm font-semibold text-[#203b5e]">Members</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {workspace.members.map((member) => (
                    <li key={member._id} className="flex min-w-0 items-center gap-3 rounded-lg border border-[#e0e5ed] p-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#dce5f0] text-sm font-semibold text-[#203b5e]" aria-hidden="true">
                        {member.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-[#263b58]">{member.name}</span>
                        <span className="block truncate text-xs text-[#65758b]">{member.email}</span>
                      </span>
                      <span className="text-xs text-[#65758b]">{member.role}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={`/tasks?workspace=${workspace._id}`}
                className="mt-7 inline-flex min-h-11 items-center rounded-lg border border-[#203b5e] px-5 text-sm font-semibold text-[#203b5e] no-underline transition-colors hover:bg-[#edf1f7]"
              >
                Open shared tasks
              </Link>
            </>
          )}
        </section>
      </div>
    </main>
  );
};

export default Workspaces;
