import { type CSSProperties, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AppScaffold } from "../../components/layout/AppScaffold";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/Dialog";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator
} from "../../components/ui/DropdownMenu";
import { Panel } from "../../components/ui/Panel";
import { KebabIcon, PlusIcon } from "../../components/ui/icons";
import { isTauriRuntime } from "../../lib/runtime";
import { getProjectProgress, type ProjectProgress } from "./project-progress";
import { useWorkspaceStore } from "./project-store";

type ProjectTaskState = "not-started" | "in-progress" | "completed";
type ProgressRingStyle = CSSProperties & { "--project-progress": string };

interface ProjectCardTaskProgress {
  completedCount: number;
  totalCount: number;
  percentComplete: number;
}

function getProjectCardTaskProgress(
  progress: ProjectProgress
): ProjectCardTaskProgress {
  const taskSteps = progress.steps.filter((step) => step.id !== "identity");
  const hasUserProgress = taskSteps.some(
    (step) => step.id !== "validation" && step.status !== "empty"
  );
  const completedCount = hasUserProgress
    ? taskSteps.filter((step) => step.status === "complete").length
    : 0;
  const totalCount = taskSteps.length;

  return {
    completedCount,
    totalCount,
    percentComplete:
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  };
}

function getProjectTaskState(
  taskProgress: ProjectCardTaskProgress
): ProjectTaskState {
  if (taskProgress.completedCount === 0) {
    return "not-started";
  }

  if (taskProgress.completedCount === taskProgress.totalCount) {
    return "completed";
  }

  return "in-progress";
}

function getPreviewVariant(index: number) {
  return (index % 3) + 1;
}

function renderPcbPreview(variant: number) {
  return (
    <div className="project-preview__board" aria-hidden="true">
      <span className="project-preview__chip project-preview__chip--main" />
      <span className="project-preview__chip project-preview__chip--aux" />
      <span className="project-preview__module" />
      <span className="project-preview__trace project-preview__trace--a" />
      <span className="project-preview__trace project-preview__trace--b" />
      <span className="project-preview__trace project-preview__trace--c" />
      <span className="project-preview__trace project-preview__trace--d" />
      <span className="project-preview__via project-preview__via--a" />
      <span className="project-preview__via project-preview__via--b" />
      <span className="project-preview__via project-preview__via--c" />
      <span className="project-preview__via project-preview__via--d" />
      {variant === 2 ? (
        <span className="project-preview__trace project-preview__trace--e" />
      ) : null}
      {variant === 3 ? (
        <span className="project-preview__module project-preview__module--wide" />
      ) : null}
    </div>
  );
}

function ProjectProgressRing({
  percentComplete,
  state
}: {
  percentComplete: number;
  state: ProjectTaskState;
}) {
  const ringStyle: ProgressRingStyle = {
    "--project-progress": `${percentComplete}%`
  };

  return (
    <span
      className={`project-progress-ring project-progress-ring--${state}`}
      style={ringStyle}
      aria-label={`${percentComplete}% complete`}
    >
      <span className="project-progress-ring__value">{percentComplete}%</span>
    </span>
  );
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const projects = useWorkspaceStore((state) => state.projects);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const isSaving = useWorkspaceStore((state) => state.isSaving);
  const isExporting = useWorkspaceStore((state) => state.isExporting);
  const errorMessage = useWorkspaceStore((state) => state.errorMessage);
  const exportResult = useWorkspaceStore((state) => state.exportResult);
  const openProject = useWorkspaceStore((state) => state.openProject);
  const renameProject = useWorkspaceStore((state) => state.renameProject);
  const duplicateProject = useWorkspaceStore((state) => state.duplicateProject);
  const deleteProject = useWorkspaceStore((state) => state.deleteProject);
  const exportProject = useWorkspaceStore((state) => state.exportProject);
  const isDesktopRuntime = isTauriRuntime();
  const isBusy = isSaving || isExporting;
  const [searchValue, setSearchValue] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{
    projectId: string;
    projectName: string;
  } | null>(null);

  const normalizedSearch = searchValue.trim().toLowerCase();

  const visibleProjects = useMemo(() => {
    const recent = [...projects].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    if (!normalizedSearch) {
      return recent;
    }
    return recent.filter((project) =>
      [project.name, project.id, project.controller.name, project.controller.id]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch)
    );
  }, [normalizedSearch, projects]);

  const trimmedSearch = searchValue.trim();

  async function handleOpenProject(projectId: string) {
    await openProject(projectId);
    if (useWorkspaceStore.getState().activeProjectId === projectId) {
      navigate("/workspace/components");
    }
  }

  async function handleRenameProject(projectId: string, projectName: string) {
    const nextName = window.prompt("Rename project", projectName);
    if (!nextName) {
      return;
    }

    await renameProject(projectId, nextName);
  }

  async function handleDuplicateProject(
    projectId: string,
    projectName: string
  ) {
    const nextName = window.prompt(
      "Duplicate project as",
      `${projectName} Copy`
    );
    await duplicateProject(projectId, nextName ?? undefined);
  }

  function handleDeleteProject(projectId: string, projectName: string) {
    if (!isDesktopRuntime) {
      return;
    }

    setPendingDelete({ projectId, projectName });
  }

  async function confirmPendingDelete() {
    if (!pendingDelete) {
      return;
    }
    await deleteProject(pendingDelete.projectId);
  }

  async function handleExportProject(projectId: string) {
    await exportProject(projectId);
  }

  return (
    <AppScaffold
      activeNav="projects"
      searchPlaceholder="Search projects, controllers, or ids..."
      searchValue={searchValue}
      onSearchChange={setSearchValue}
      showNewProjectButton={false}
    >
      <div className="page-stack">
        <h1 className="page-title">Recent Projects</h1>

        {errorMessage ? (
          <Panel>
            <p className="form-note">{errorMessage}</p>
          </Panel>
        ) : null}

        {exportResult && exportResult.kind === "download-url" ? (
          <Panel title="Export ready" description={exportResult.message}>
            <div className="button-group">
              <a
                className="button button--secondary"
                download={exportResult.fileName}
                href={exportResult.target}
              >
                Download JSON
              </a>
            </div>
          </Panel>
        ) : null}

        {isLoading && projects.length === 0 ? (
          <Panel
            title="Loading projects"
            description="Reading local project files now."
          />
        ) : null}

        {projects.length > 0 && visibleProjects.length === 0 ? (
          <Panel
            title={`No projects match "${trimmedSearch}"`}
            description="Search checks project name, controller, and project id."
          >
            <div className="button-group">
              <Button
                onClick={() => setSearchValue("")}
                type="button"
                variant="secondary"
              >
                Clear search
              </Button>
            </div>
          </Panel>
        ) : null}

        {!isLoading && (visibleProjects.length > 0 || projects.length === 0) ? (
          <section className="project-gallery">
            {visibleProjects.map((project, index) => {
              const progress = getProjectProgress(project);
              const taskProgress = getProjectCardTaskProgress(progress);
              const taskState = getProjectTaskState(taskProgress);
              const previewVariant = getPreviewVariant(index);

              return (
                <article
                  key={project.id}
                  className={`project-tile project-tile--${taskState}`}
                >
                  <button
                    type="button"
                    className="project-tile__open"
                    disabled={isBusy}
                    aria-label={`Open ${project.name}`}
                    onClick={() => void handleOpenProject(project.id)}
                  />
                  <div
                    className={`project-preview project-preview--variant-${previewVariant}`}
                  >
                    {renderPcbPreview(previewVariant)}
                    <ProjectProgressRing
                      percentComplete={taskProgress.percentComplete}
                      state={taskState}
                    />
                  </div>
                  <h2 className="project-tile__title">{project.name}</h2>
                  <div className="project-tile__menu">
                    <DropdownMenu
                      trigger={
                        <button
                          className="button button--tertiary button--icon"
                          type="button"
                          aria-label={`Actions for ${project.name}`}
                        >
                          <KebabIcon />
                        </button>
                      }
                    >
                      <DropdownMenuItem
                        disabled={isBusy}
                        onSelect={() =>
                          void handleDuplicateProject(project.id, project.name)
                        }
                      >
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={isBusy}
                        onSelect={() => void handleExportProject(project.id)}
                      >
                        Export bundle
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={isBusy}
                        onSelect={() =>
                          void handleRenameProject(project.id, project.name)
                        }
                      >
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        destructive
                        disabled={isBusy || !isDesktopRuntime}
                        title={
                          isDesktopRuntime
                            ? undefined
                            : "Open the desktop app to delete projects."
                        }
                        onSelect={() =>
                          handleDeleteProject(project.id, project.name)
                        }
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenu>
                  </div>
                </article>
              );
            })}

            <Link
              className="project-card--new"
              to="/projects/new"
              aria-label="Create new project"
            >
              <span className="project-preview project-preview--new">
                {renderPcbPreview(1)}
                <span className="project-card--new__plus" aria-hidden="true">
                  <PlusIcon />
                </span>
              </span>
              <strong>New Project</strong>
            </Link>
          </section>
        ) : null}
      </div>
      <ConfirmDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDelete(null);
          }
        }}
        title={
          pendingDelete
            ? `Delete "${pendingDelete.projectName}"?`
            : "Delete project"
        }
        description="This permanently removes the project document and any saved KiCad bundle. The action cannot be undone."
        confirmLabel="Delete project"
        destructive
        busy={isBusy}
        onConfirm={confirmPendingDelete}
      />
    </AppScaffold>
  );
}
