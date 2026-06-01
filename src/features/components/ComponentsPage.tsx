import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type SVGProps
} from "react";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/Dialog";
import { Panel } from "../../components/ui/Panel";
import { ProtocolBadge } from "../../components/ui/ProtocolBadge";
import { SpecGrid, SpecRow } from "../../components/ui/SpecGrid";
import { StatusDot, type StatusTone } from "../../components/ui/StatusDot";
import {
  ChipIcon,
  DebugIcon,
  GridIcon,
  MemoryIcon,
  PlusIcon,
  PowerIcon,
  RadioIcon,
  SearchIcon,
  SensorIcon
} from "../../components/ui/icons";
import { catalog } from "../catalog/catalog";
import { useWorkspaceStore } from "../projects/project-store";
import { useProjectShell } from "../workspace/project-shell-context";
import type {
  ComponentStatus,
  WorkspaceProjectComponent
} from "../../types/domain";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

function categoryIcon(label: string): IconComponent {
  const value = label.toLowerCase();
  if (
    value.includes("memor") ||
    value.includes("storage") ||
    value.includes("flash")
  ) {
    return MemoryIcon;
  }
  if (value.includes("sensor")) {
    return SensorIcon;
  }
  if (value.includes("power")) {
    return PowerIcon;
  }
  if (
    value.includes("wireless") ||
    value.includes("radio") ||
    value.includes("rf") ||
    value.includes("comm")
  ) {
    return RadioIcon;
  }
  if (value.includes("debug") || value.includes("connector")) {
    return DebugIcon;
  }
  if (value.includes("microcontroller") || value.includes("analog")) {
    return ChipIcon;
  }
  return GridIcon;
}

function statusTone(status: ComponentStatus): StatusTone {
  if (status === "Connected") {
    return "success";
  }
  if (status === "Partially defined") {
    return "warning";
  }
  return "neutral";
}

export function ComponentsPage() {
  const currentProject = useWorkspaceStore((state) => state.currentProject);
  const isSaving = useWorkspaceStore((state) => state.isSaving);
  const errorMessage = useWorkspaceStore((state) => state.errorMessage);
  const addComponentToCurrentProject = useWorkspaceStore(
    (state) => state.addComponentToCurrentProject
  );
  const removeComponentFromCurrentProject = useWorkspaceStore(
    (state) => state.removeComponentFromCurrentProject
  );
  const renameComponentInCurrentProject = useWorkspaceStore(
    (state) => state.renameComponentInCurrentProject
  );
  const [activeCategoryId, setActiveCategoryId] = useState(
    catalog.categories[0]?.id ?? ""
  );
  const [query, setQuery] = useState("");
  const [pendingRemove, setPendingRemove] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const visibleEntries = useMemo(() => {
    if (normalizedQuery) {
      return catalog.components.filter((entry) =>
        `${entry.name} ${entry.summary} ${entry.supportedProtocols.join(" ")}`
          .toLowerCase()
          .includes(normalizedQuery)
      );
    }
    return catalog.components.filter(
      (entry) => entry.categoryId === activeCategoryId
    );
  }, [activeCategoryId, normalizedQuery]);

  const { setInspector } = useProjectShell();
  useEffect(() => {
    if (!currentProject) {
      setInspector(null);
      return;
    }

    setInspector(
      <Panel
        eyebrow="Project BOM"
        title={`Devices — ${currentProject.components.length}`}
      >
        {currentProject.components.length === 0 ? (
          <p className="panel__description">
            No devices yet. Add parts from the catalog on the left.
          </p>
        ) : (
          <ul className="list-reset bom-list">
            {currentProject.components.map((component) => (
              <BomRow
                key={component.id}
                component={component}
                isSaving={isSaving}
                onRename={(value) =>
                  void renameComponentInCurrentProject(component.id, value)
                }
                onRemove={() =>
                  setPendingRemove({
                    id: component.id,
                    name: component.instanceName
                  })
                }
              />
            ))}
          </ul>
        )}
      </Panel>
    );
    return () => setInspector(null);
  }, [setInspector, currentProject, isSaving, renameComponentInCurrentProject]);

  if (!currentProject) {
    return null;
  }

  return (
    <div className="components-layout">
      <Panel eyebrow="Library categories" title="Browse by role">
        <div className="category-list">
          {catalog.categories.map((category) => {
            const Icon = categoryIcon(category.label);
            const active = !normalizedQuery && category.id === activeCategoryId;
            return (
              <button
                key={category.id}
                className={
                  active
                    ? "category-item category-item--active"
                    : "category-item"
                }
                onClick={() => {
                  setQuery("");
                  setActiveCategoryId(category.id);
                }}
                type="button"
              >
                <Icon />
                {category.label}
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="stack-lg">
        <label className="library-search">
          <span className="topbar__search">
            <span className="topbar__search-icon">
              <SearchIcon />
            </span>
            <input
              className="topbar__search-input"
              type="search"
              aria-label="Search component library"
              placeholder="Search component library…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </span>
        </label>

        {errorMessage ? <p className="form-note">{errorMessage}</p> : null}

        {visibleEntries.length === 0 ? (
          <Panel
            title="No matching parts"
            description={
              normalizedQuery
                ? `Nothing in the catalog matches "${query.trim()}".`
                : "This category has no parts yet."
            }
          />
        ) : (
          <div className="library-grid">
            {visibleEntries.map((entry) => (
              <article key={entry.id} className="library-card">
                <div className="library-card__top">
                  <span className="icon-tile" aria-hidden="true">
                    {(() => {
                      const Icon = categoryIcon(entry.categoryLabel);
                      return <Icon />;
                    })()}
                  </span>
                  <span className="library-card__category">
                    {entry.categoryLabel}
                  </span>
                </div>
                <div className="library-card__heading">
                  <h3>{entry.name}</h3>
                  <p className="library-card__summary">{entry.summary}</p>
                </div>
                <SpecGrid>
                  <SpecRow
                    label="Interface"
                    value={entry.supportedProtocols.join(" / ")}
                  />
                  <SpecRow label="Voltage" value={entry.voltage} />
                  <SpecRow label="Package" value={entry.packageName} />
                </SpecGrid>
                <div className="chip-row">
                  {entry.supportedProtocols.map((protocol) => (
                    <ProtocolBadge key={protocol} protocol={protocol} />
                  ))}
                </div>
                <Button
                  className="button--block"
                  disabled={isSaving}
                  onClick={() => void addComponentToCurrentProject(entry.id)}
                  type="button"
                  variant="secondary"
                >
                  <PlusIcon width={16} height={16} />
                  Add to project
                </Button>
              </article>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingRemove != null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingRemove(null);
          }
        }}
        title={
          pendingRemove ? `Remove "${pendingRemove.name}"?` : "Remove component"
        }
        description="This removes the device from the project and clears any connection records that depend on it."
        confirmLabel="Remove device"
        destructive
        busy={isSaving}
        onConfirm={() => {
          if (pendingRemove) {
            return removeComponentFromCurrentProject(pendingRemove.id);
          }
        }}
      />
    </div>
  );
}

interface BomRowProps {
  component: WorkspaceProjectComponent;
  isSaving: boolean;
  onRename: (value: string) => void;
  onRemove: () => void;
}

function BomRow({ component, isSaving, onRename, onRemove }: BomRowProps) {
  const [value, setValue] = useState(component.instanceName);

  useEffect(() => {
    setValue(component.instanceName);
  }, [component.instanceName]);

  function commit() {
    const trimmed = value.trim();
    if (!trimmed || trimmed === component.instanceName) {
      setValue(component.instanceName);
      return;
    }
    onRename(trimmed);
  }

  return (
    <li className="bom-row">
      <input
        className="field__control"
        disabled={isSaving}
        onBlur={commit}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
        }}
        aria-label={`Rename ${component.partName}`}
        type="text"
        value={value}
      />
      <div className="bom-row__meta">
        <span className="bom-row__part">{component.partName}</span>
        <StatusDot
          tone={statusTone(component.status)}
          label={component.status}
        />
      </div>
      <Button
        className="bom-row__remove"
        disabled={isSaving}
        onClick={onRemove}
        type="button"
        variant="ghost"
      >
        Remove
      </Button>
    </li>
  );
}
