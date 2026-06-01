import { NavLink } from "react-router-dom";
import clsx from "clsx";
import type {
  ProjectProgress,
  ProjectStepId
} from "../projects/project-progress";
import "./ProjectProgressStrip.css";

interface ProjectProgressStripProps {
  progress: ProjectProgress;
}

export function ProjectProgressStrip({ progress }: ProjectProgressStripProps) {
  const steps = progress.steps.filter((step) => step.id !== "export");
  const exportStep = progress.steps.find((step) => step.id === "export");

  return (
    <nav className="progress-strip" aria-label="Project progress">
      <ol className="progress-strip__steps">
        {steps.map((step, index) => (
          <li
            key={step.id}
            className={clsx(
              "progress-strip__step",
              `progress-strip__step--${step.status}`
            )}
          >
            <NavLink
              to={step.href}
              end
              title={getStepRouteHint(step.id) ?? undefined}
              className={({ isActive }) =>
                clsx(
                  "progress-strip__link",
                  isActive && "progress-strip__link--active"
                )
              }
            >
              <span className="progress-strip__index" aria-hidden>
                {index + 1}
              </span>
              <span className="progress-strip__text">
                <span className="progress-strip__label">{step.label}</span>
                <span className="progress-strip__summary">{step.summary}</span>
              </span>
            </NavLink>
          </li>
        ))}
      </ol>

      {exportStep ? (
        <NavLink
          to={exportStep.href}
          end
          title="Export the KiCad starter bundle from the project header."
          className={({ isActive }) =>
            clsx(
              "progress-strip__export",
              `progress-strip__export--${exportStep.status}`,
              isActive && "progress-strip__export--active"
            )
          }
        >
          <span className="progress-strip__dot" aria-hidden />
          <span className="progress-strip__text">
            <span className="progress-strip__label">Export</span>
            <span className="progress-strip__summary">
              {exportStep.summary}
            </span>
          </span>
        </NavLink>
      ) : null}
    </nav>
  );
}

function getStepRouteHint(stepId: ProjectStepId): string | null {
  switch (stepId) {
    case "pin-mapping":
      return "Opens /workspace/connections for pin assignment.";
    case "validation":
      return "Opens /workspace/overview until Validation has its own screen.";
    default:
      return null;
  }
}
