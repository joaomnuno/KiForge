import { useEffect, useMemo, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { ProtocolBadge } from "../../components/ui/ProtocolBadge";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { StatusDot } from "../../components/ui/StatusDot";
import { PlusIcon } from "../../components/ui/icons";
import {
  autoAssignDraft,
  buildConnectionDraft,
  buildConnectionRecordFromDraft,
  getAllowedBusModes,
  getCompatibleProtocolOptions,
  getDraftSignalRows,
  getInterfaceOptions,
  getAvailableOptionalSignals,
  getProjectValidationSummary,
  normalizeConnectionDraft,
  type ConnectionDraft
} from "./planner";
import { useWorkspaceStore } from "../projects/project-store";
import { useProjectShell } from "../workspace/project-shell-context";

export function ConnectionsPage() {
  const currentProject = useWorkspaceStore((state) => state.currentProject);
  const isSaving = useWorkspaceStore((state) => state.isSaving);
  const errorMessage = useWorkspaceStore((state) => state.errorMessage);
  const saveConnectionToCurrentProject = useWorkspaceStore(
    (state) => state.saveConnectionToCurrentProject
  );
  const deleteConnectionFromCurrentProject = useWorkspaceStore(
    (state) => state.deleteConnectionFromCurrentProject
  );
  const [selectedComponentId, setSelectedComponentId] = useState("");
  const [draft, setDraft] = useState<ConnectionDraft | null>(null);

  const activeComponent = useMemo(
    () =>
      currentProject?.components.find(
        (component) => component.id === selectedComponentId
      ) ??
      currentProject?.components[0] ??
      null,
    [currentProject, selectedComponentId]
  );

  useEffect(() => {
    if (!currentProject || currentProject.components.length === 0) {
      setSelectedComponentId("");
      return;
    }

    if (
      !selectedComponentId ||
      !currentProject.components.some(
        (component) => component.id === selectedComponentId
      )
    ) {
      setSelectedComponentId(currentProject.components[0].id);
    }
  }, [currentProject, selectedComponentId]);

  useEffect(() => {
    if (!currentProject || !activeComponent) {
      setDraft(null);
      return;
    }

    setDraft(buildConnectionDraft(currentProject, activeComponent.id));
  }, [activeComponent, currentProject]);

  const existingConnection = useMemo(
    () =>
      activeComponent && currentProject
        ? (currentProject.connections.find(
            (connection) => connection.componentId === activeComponent.id
          ) ?? null)
        : null,
    [activeComponent, currentProject]
  );

  const compatibleProtocols = useMemo(
    () =>
      currentProject && activeComponent
        ? getCompatibleProtocolOptions(currentProject, activeComponent)
        : [],
    [activeComponent, currentProject]
  );

  const interfaceOptions = useMemo(
    () =>
      currentProject && draft?.protocol
        ? getInterfaceOptions(
            currentProject,
            draft.protocol,
            draft.existingConnectionId
          )
        : [],
    [currentProject, draft]
  );

  const allowedBusModes = useMemo(
    () =>
      getAllowedBusModes(
        interfaceOptions.find(
          (option) => option.name === draft?.controllerInterface
        )
      ),
    [draft?.controllerInterface, interfaceOptions]
  );

  const availableOptionalSignals = useMemo(
    () =>
      currentProject && draft
        ? getAvailableOptionalSignals(
            currentProject,
            draft.componentId,
            draft.protocol
          )
        : [],
    [currentProject, draft]
  );

  const signalRows = useMemo(
    () =>
      currentProject && draft ? getDraftSignalRows(currentProject, draft) : [],
    [currentProject, draft]
  );

  const summary = useMemo(
    () => (currentProject ? getProjectValidationSummary(currentProject) : null),
    [currentProject]
  );

  const assignedSignalCount = signalRows.filter(
    (row) => row.selectedPin
  ).length;

  function updateDraft(
    mutator: (currentDraft: ConnectionDraft) => ConnectionDraft
  ) {
    if (!currentProject) {
      return;
    }

    setDraft((currentDraft) => {
      if (!currentDraft) {
        return currentDraft;
      }

      return normalizeConnectionDraft(currentProject, mutator(currentDraft));
    });
  }

  function selectComponent(componentId: string) {
    setSelectedComponentId(componentId);
  }

  function handleNewConnection() {
    if (!currentProject) {
      return;
    }

    const nextComponent =
      currentProject.components.find(
        (component) =>
          !currentProject.connections.some(
            (connection) => connection.componentId === component.id
          )
      ) ?? currentProject.components[0];

    if (nextComponent) {
      setSelectedComponentId(nextComponent.id);
    }
  }

  async function handleSaveConnection() {
    if (!currentProject || !draft) {
      return;
    }

    const connection = buildConnectionRecordFromDraft(currentProject, draft);
    if (!connection) {
      return;
    }

    await saveConnectionToCurrentProject(connection);
  }

  async function handleDeleteConnection() {
    if (!existingConnection) {
      return;
    }

    await deleteConnectionFromCurrentProject(existingConnection.id);
  }

  function handleResetDraft() {
    if (!currentProject || !activeComponent) {
      return;
    }

    setDraft(buildConnectionDraft(currentProject, activeComponent.id));
  }

  const { setInspector } = useProjectShell();
  useEffect(() => {
    if (!currentProject || currentProject.components.length === 0) {
      setInspector(null);
      return;
    }
    setInspector(
      <>
        <Panel
          eyebrow="Connection inspector"
          title={
            activeComponent
              ? `${activeComponent.instanceName}${draft?.protocol ? ` · ${draft.protocol}` : ""}`
              : "No device selected"
          }
          description={
            draft?.controllerInterface
              ? `${draft.controllerInterface} · ${draft.busMode.toLowerCase()} bus.`
              : "Pick a protocol and interface to assign pins."
          }
        >
          {signalRows.length === 0 ? (
            <p className="panel__description">No signal rows yet.</p>
          ) : (
            <>
              <ProgressBar
                label="Signals assigned"
                value={assignedSignalCount}
                max={signalRows.length}
                tone={
                  signalRows.some((row) => row.status === "Conflict")
                    ? "error"
                    : "primary"
                }
              />
              <table className="signal-table">
                <thead>
                  <tr>
                    <th>Signal</th>
                    <th>Pin</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {signalRows.map((row) => (
                    <tr key={row.signal}>
                      <td>{row.signal}</td>
                      <td>{row.selectedPin || "—"}</td>
                      <td>
                        <StatusDot
                          tone={
                            row.status === "Conflict"
                              ? "error"
                              : row.status === "Valid"
                                ? "success"
                                : "warning"
                          }
                          label={row.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </Panel>

        <Panel
          eyebrow="Controller availability"
          title={
            draft?.protocol
              ? `${draft.protocol} controller paths`
              : "Choose a protocol"
          }
        >
          {interfaceOptions.length === 0 ? (
            <p className="panel__description">
              No controller interfaces are available for this protocol yet.
            </p>
          ) : (
            <ul className="list-reset stack-sm">
              {interfaceOptions.map((option) => (
                <li key={option.name} className="availability-item">
                  <div>
                    <strong>{option.name}</strong>
                    <span>{option.description}</span>
                  </div>
                  <StatusDot
                    tone={
                      option.usageLabel === "Unused"
                        ? "success"
                        : option.usageLabel === "Shared bus"
                          ? "primary"
                          : "warning"
                    }
                    label={option.usageLabel}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel eyebrow="Validation" title="Project issues">
          {currentProject.issues.length === 0 ? (
            <p className="panel__description">
              No validation issues across the project.
            </p>
          ) : (
            <ul className="list-reset stack-sm">
              {currentProject.issues.map((issue) => (
                <li key={issue.id} className={`issue issue--${issue.severity}`}>
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </>
    );
    return () => setInspector(null);
  }, [
    setInspector,
    currentProject,
    activeComponent,
    draft,
    signalRows,
    assignedSignalCount,
    interfaceOptions
  ]);

  if (!currentProject || currentProject.components.length === 0) {
    return null;
  }

  return (
    <div className="page-stack">
      <header className="page-hero connections-hero">
        <div>
          <p className="eyebrow">Connection planner</p>
          <h1 className="page-title">Connections</h1>
          <p className="page-subtitle">
            Define how project devices communicate and assign controller
            interfaces.
          </p>
          {summary ? (
            <div className="connections-stats">
              <StatusDot
                tone={
                  summary.connectedDevices === summary.totalDevices
                    ? "success"
                    : "neutral"
                }
                label={`${summary.connectedDevices}/${summary.totalDevices} connected`}
              />
              <StatusDot
                tone={summary.errorConflicts > 0 ? "error" : "success"}
                label={`${summary.errorConflicts} conflicts`}
              />
              <StatusDot
                tone={summary.warningCount > 0 ? "warning" : "neutral"}
                label={`${summary.warningCount} warnings`}
              />
            </div>
          ) : null}
        </div>
        <div className="button-group">
          <Button
            disabled={!draft || isSaving}
            onClick={() =>
              currentProject && draft
                ? setDraft(autoAssignDraft(currentProject, draft))
                : undefined
            }
            type="button"
            variant="secondary"
          >
            Auto-assign
          </Button>
          <Button
            disabled={isSaving}
            onClick={handleNewConnection}
            type="button"
          >
            <PlusIcon width={16} height={16} />
            New connection
          </Button>
        </div>
      </header>

      <div className="connections-layout">
        <Panel eyebrow="Project devices" title="Navigator">
          <div className="device-list">
            {currentProject.components.map((component) => (
              <button
                key={component.id}
                className={
                  component.id === activeComponent?.id
                    ? "device-list__item device-list__item--active"
                    : "device-list__item"
                }
                onClick={() => selectComponent(component.id)}
                type="button"
              >
                <div className="device-list__body">
                  <strong>{component.instanceName}</strong>
                  <span>{component.partName}</span>
                  <div className="chip-row">
                    {component.supportedProtocols.map((protocol) => (
                      <ProtocolBadge key={protocol} protocol={protocol} />
                    ))}
                  </div>
                </div>
                <StatusDot
                  tone={
                    component.status === "Connected"
                      ? "success"
                      : component.status === "Partially defined"
                        ? "warning"
                        : "neutral"
                  }
                  label={component.status}
                />
              </button>
            ))}
          </div>
        </Panel>

        <div className="stack-lg">
          <Panel
            eyebrow="Connection planner"
            title="Active connections"
            description="Saved connections — click any card to reopen."
          >
            {errorMessage ? <p className="form-note">{errorMessage}</p> : null}
            {currentProject.connections.length === 0 ? (
              <p className="panel__description">
                No logical connections have been saved for this project yet.
              </p>
            ) : (
              <div className="connection-grid">
                {currentProject.connections.map((connection) => (
                  <button
                    key={connection.id}
                    className={
                      connection.componentId === activeComponent?.id
                        ? "connection-card connection-card--active"
                        : "connection-card"
                    }
                    onClick={() => selectComponent(connection.componentId)}
                    type="button"
                  >
                    <div className="connection-card__header">
                      <div>
                        <h3>{connection.name}</h3>
                        <p>{connection.peerPart}</p>
                      </div>
                      <StatusBadge label={connection.status} />
                    </div>
                    <div className="chip-row">
                      <ProtocolBadge protocol={connection.protocol} />
                      <span className="chip">
                        {connection.controllerInterface}
                      </span>
                      <span className="chip">{connection.busMode} bus</span>
                    </div>
                    <p className="connection-card__pins">
                      Pins: {connection.pins.join(" / ") || "Unassigned"}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            eyebrow="Builder"
            title={
              activeComponent
                ? `Plan ${activeComponent.instanceName}`
                : "Select a device"
            }
            description={
              activeComponent
                ? `Plan protocol, interface, and pins for ${activeComponent.partName}.`
                : "Select a device from the navigator."
            }
          >
            {!activeComponent ? (
              <p className="panel__description">
                No component is selected for planning.
              </p>
            ) : compatibleProtocols.length === 0 ? (
              <p className="panel__description">
                {activeComponent.instanceName} has no compatible controller
                interface on {currentProject.controller.name}.
              </p>
            ) : !draft ? (
              <p className="panel__description">
                The planner could not initialize this connection draft.
              </p>
            ) : (
              <>
                <div className="planner-section">
                  <p className="eyebrow">Compatible protocols</p>
                  <div className="button-group">
                    {compatibleProtocols.map((option) => (
                      <button
                        key={option.protocol}
                        className={
                          draft.protocol === option.protocol
                            ? "filter-pill filter-pill--active"
                            : "filter-pill"
                        }
                        onClick={() =>
                          updateDraft((currentDraft) => ({
                            ...currentDraft,
                            protocol: option.protocol
                          }))
                        }
                        type="button"
                      >
                        {option.protocol}
                      </button>
                    ))}
                  </div>
                  <p className="planner-note">
                    {
                      compatibleProtocols.find(
                        (option) => option.protocol === draft.protocol
                      )?.notes
                    }
                  </p>
                </div>

                <div className="planner-form-grid">
                  <label className="field">
                    <span>Controller interface</span>
                    <select
                      className="field__control"
                      onChange={(event) =>
                        updateDraft((currentDraft) => ({
                          ...currentDraft,
                          controllerInterface: event.target.value
                        }))
                      }
                      value={draft.controllerInterface}
                    >
                      {interfaceOptions.map((option) => (
                        <option
                          disabled={option.disabled}
                          key={option.name}
                          value={option.name}
                        >
                          {option.name} · {option.usageLabel}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="field">
                    <span>Bus usage</span>
                    <div className="button-group">
                      {allowedBusModes.map((busMode) => (
                        <button
                          key={busMode}
                          className={
                            draft.busMode === busMode
                              ? "filter-pill filter-pill--active"
                              : "filter-pill"
                          }
                          onClick={() =>
                            updateDraft((currentDraft) => ({
                              ...currentDraft,
                              busMode
                            }))
                          }
                          type="button"
                        >
                          {busMode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="planner-section">
                  <div className="planner-section__header">
                    <div>
                      <p className="eyebrow">Signal assignments</p>
                      <p className="planner-note">
                        Auto-assign fills required signals. Override anytime.
                      </p>
                    </div>
                  </div>

                  <div className="planner-row-list">
                    {signalRows.map((row) => (
                      <div
                        key={row.signal}
                        className={
                          row.status === "Conflict"
                            ? "planner-row planner-row--conflict"
                            : "planner-row"
                        }
                      >
                        <div className="planner-row__meta">
                          <strong>{row.signal}</strong>
                          <span>
                            {row.optional
                              ? "Optional signal"
                              : "Required signal"}
                          </span>
                        </div>

                        <select
                          className="field__control"
                          onChange={(event) =>
                            updateDraft((currentDraft) => ({
                              ...currentDraft,
                              assignments: {
                                ...currentDraft.assignments,
                                [row.signal]: event.target.value
                              }
                            }))
                          }
                          value={row.selectedPin}
                        >
                          <option value="">Unassigned</option>
                          {row.candidates.map((candidate) => (
                            <option
                              key={`${row.signal}-${candidate.pin}`}
                              value={candidate.pin}
                            >
                              {candidate.pin} · {candidate.note}
                            </option>
                          ))}
                        </select>

                        <StatusBadge label={row.status} />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="planner-section">
                  <p className="eyebrow">Optional signals</p>
                  {availableOptionalSignals.length === 0 ? (
                    <p className="planner-note">
                      This protocol has no optional signals in the catalog.
                    </p>
                  ) : (
                    <div className="button-group">
                      {availableOptionalSignals.map((signal) => {
                        const enabled = draft.enabledOptionalSignals.includes(
                          signal.name
                        );

                        return (
                          <button
                            key={signal.name}
                            className={
                              enabled
                                ? "filter-pill filter-pill--active"
                                : "filter-pill"
                            }
                            onClick={() =>
                              updateDraft((currentDraft) => ({
                                ...currentDraft,
                                enabledOptionalSignals: enabled
                                  ? currentDraft.enabledOptionalSignals.filter(
                                      (currentSignal) =>
                                        currentSignal !== signal.name
                                    )
                                  : [
                                      ...currentDraft.enabledOptionalSignals,
                                      signal.name
                                    ]
                              }))
                            }
                            type="button"
                          >
                            {enabled
                              ? `Remove ${signal.name}`
                              : `Add ${signal.name}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="planner-summary">
                  <div>
                    <dt>Device</dt>
                    <dd>{activeComponent.partName}</dd>
                  </div>
                  <div>
                    <dt>Protocol</dt>
                    <dd>{draft.protocol}</dd>
                  </div>
                  <div>
                    <dt>Interface</dt>
                    <dd>{draft.controllerInterface || "Unassigned"}</dd>
                  </div>
                  <div>
                    <dt>Bus mode</dt>
                    <dd>{draft.busMode}</dd>
                  </div>
                </div>

                <div className="form-actions">
                  <div className="button-group">
                    <Button
                      disabled={isSaving}
                      onClick={handleResetDraft}
                      type="button"
                      variant="ghost"
                    >
                      Reset
                    </Button>
                    {existingConnection ? (
                      <Button
                        disabled={isSaving}
                        onClick={() => void handleDeleteConnection()}
                        type="button"
                        variant="ghost"
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>

                  <Button
                    disabled={
                      isSaving || !draft.protocol || !draft.controllerInterface
                    }
                    onClick={() => void handleSaveConnection()}
                    type="button"
                  >
                    {existingConnection ? "Save changes" : "Save connection"}
                  </Button>
                </div>
              </>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
