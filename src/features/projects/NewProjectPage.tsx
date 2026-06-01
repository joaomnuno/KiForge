import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { AppScaffold } from "../../components/layout/AppScaffold";
import { Button } from "../../components/ui/Button";
import { Panel } from "../../components/ui/Panel";
import { ProtocolBadge } from "../../components/ui/ProtocolBadge";
import { Select, type SelectOption } from "../../components/ui/Select";
import { SpecGrid, SpecRow } from "../../components/ui/SpecGrid";
import { StatusDot } from "../../components/ui/StatusDot";
import { CpuIcon } from "../../components/ui/icons";
import { catalog } from "../catalog/catalog";
import { findProjectTemplate } from "../templates/templates-catalog";
import { getInitialControllerId } from "./project-mappers";
import { createProjectInputSchema } from "./project-schemas";
import { useWorkspaceStore } from "./project-store";
import type {
  ControllerCatalogEntry,
  CreateProjectInput,
  PlannerProtocol
} from "../../types/domain";

interface NewProjectLocationState {
  templateId?: string;
}

function pinCountFromPackage(packageName: string): number | null {
  const match = packageName.match(/(\d+)\s*$/);
  return match ? Number(match[1]) : null;
}

function interfaceCount(
  controller: ControllerCatalogEntry,
  protocol: PlannerProtocol
): number {
  return controller.interfaces.filter((entry) => entry.protocol === protocol)
    .length;
}

const controllerOptions: SelectOption[] = catalog.controllers.map(
  (controller) => ({
    value: controller.id,
    label: controller.name,
    description: `${controller.packageName} · ${controller.voltage}`,
    keywords: controller.protocols.join(" ")
  })
);

export function NewProjectPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const incomingTemplateId =
    (location.state as NewProjectLocationState | null)?.templateId ?? null;
  const incomingTemplate = findProjectTemplate(incomingTemplateId);
  const createProject = useWorkspaceStore((state) => state.createProject);
  const addComponentToCurrentProject = useWorkspaceStore(
    (state) => state.addComponentToCurrentProject
  );
  const isSaving = useWorkspaceStore((state) => state.isSaving);
  const errorMessage = useWorkspaceStore((state) => state.errorMessage);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors }
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectInputSchema),
    defaultValues: {
      name: incomingTemplate?.defaultProjectName ?? "Flight Controller Rev B",
      description:
        incomingTemplate?.defaultDescription ??
        "Next-gen drone controller with high-speed logging and sensing.",
      controllerId: incomingTemplate?.controllerId ?? getInitialControllerId(),
      template: incomingTemplate?.name ?? "Blank project",
      voltageDomain: incomingTemplate?.voltageDomain ?? "3.3V",
      outputTarget:
        incomingTemplate?.outputTarget ?? "Generate KiCad starter project"
    }
  });

  const selectedControllerId = watch("controllerId");

  const selectedController = useMemo(
    () =>
      catalog.controllers.find(
        (controller) => controller.id === selectedControllerId
      ) ?? catalog.controllers[0],
    [selectedControllerId]
  );

  async function onSubmit(values: CreateProjectInput) {
    const project = await createProject(values);
    if (!project) {
      return;
    }

    if (incomingTemplate) {
      for (const componentId of incomingTemplate.componentCatalogIds) {
        await addComponentToCurrentProject(componentId);
      }
    }

    navigate("/workspace/components");
  }

  const pinCount = selectedController
    ? pinCountFromPackage(selectedController.packageName)
    : null;

  return (
    <AppScaffold
      activeNav="projects"
      inspector={
        selectedController ? (
          <>
            <Panel
              eyebrow="Selected controller"
              title={selectedController.name}
            >
              <div
                className="package-preview"
                role="img"
                aria-label={`${selectedController.packageName} package`}
              >
                <CpuIcon width={34} height={34} />
                <span className="package-preview__name">
                  {selectedController.packageName}
                </span>
              </div>

              <SpecGrid>
                {pinCount !== null ? (
                  <SpecRow label="Pins" value={`${pinCount}`} />
                ) : null}
                <SpecRow
                  label="Package"
                  value={selectedController.packageName}
                />
                <SpecRow
                  label="SPI"
                  value={`${interfaceCount(selectedController, "SPI")}`}
                />
                <SpecRow
                  label="I2C"
                  value={`${interfaceCount(selectedController, "I2C")}`}
                />
                <SpecRow
                  label="UART"
                  value={`${interfaceCount(selectedController, "UART")}`}
                />
                <SpecRow label="Voltage" value={selectedController.voltage} />
              </SpecGrid>

              <div className="chip-row">
                {selectedController.protocols.map((protocol) => (
                  <ProtocolBadge key={protocol} protocol={protocol} />
                ))}
              </div>

              <div className="inspector-callout">
                <StatusDot tone="success" label="Verified & available" />
              </div>

              {selectedController.notes ? (
                <p className="panel__description">{selectedController.notes}</p>
              ) : null}
            </Panel>

            <Panel eyebrow="Setup notes" title="What this page locks in">
              <ul className="list-reset stack-sm">
                <li className="inspector-row">
                  <strong>Controller choice</strong>
                  <span>
                    Drives interface availability and pin candidates later.
                  </span>
                </li>
                <li className="inspector-row">
                  <strong>Template</strong>
                  <span>
                    Preselects defaults but every field stays editable here.
                  </span>
                </li>
                <li className="inspector-row">
                  <strong>Output target</strong>
                  <span>Defaults to a KiCad starter project bundle.</span>
                </li>
              </ul>
            </Panel>
          </>
        ) : null
      }
    >
      <div className="page-stack page-stack--narrow">
        <section className="page-hero">
          <div>
            <p className="eyebrow">New workspace</p>
            <h1 className="page-title">Create New Project</h1>
            <p className="page-subtitle">
              Define the identity and target platform before adding devices.
            </p>
          </div>
        </section>

        <Panel>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <label className="field field--full">
              <span>Project name</span>
              <input {...register("name")} className="field__control" />
              {errors.name ? (
                <small className="field__error">{errors.name.message}</small>
              ) : null}
            </label>

            <label className="field field--full">
              <span>Description</span>
              <textarea
                {...register("description")}
                className="field__control field__control--textarea"
                rows={4}
              />
              {errors.description ? (
                <small className="field__error">
                  {errors.description.message}
                </small>
              ) : null}
            </label>

            <div className="field field--full">
              <span id="controller-label">Target controller</span>
              <Select
                options={controllerOptions}
                value={selectedControllerId}
                onValueChange={(value) =>
                  setValue("controllerId", value, { shouldValidate: true })
                }
                labelId="controller-label"
                searchPlaceholder="Search controllers…"
              />
            </div>

            <label className="field">
              <span>Project template</span>
              <select {...register("template")} className="field__control">
                <option>Blank project</option>
                <option>Sensor board</option>
                <option>Data logger</option>
                <option>Communications node</option>
              </select>
            </label>

            <label className="field">
              <span>Voltage domain</span>
              <select {...register("voltageDomain")} className="field__control">
                <option>3.3V</option>
                <option>5V</option>
                <option>Mixed</option>
                <option>Undecided</option>
              </select>
            </label>

            <label className="field field--full">
              <span>Output target</span>
              <select {...register("outputTarget")} className="field__control">
                <option>Generate KiCad starter project</option>
                <option>Generate components only</option>
                <option>Generate starter sheet structure</option>
              </select>
            </label>

            {errorMessage ? (
              <p className="form-note field--full">{errorMessage}</p>
            ) : null}

            <div className="form-actions field--full">
              <Button
                onClick={() => navigate("/projects")}
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
              <Button disabled={isSaving} type="submit">
                {isSaving ? "Creating..." : "Create project"}
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </AppScaffold>
  );
}
