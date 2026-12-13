import {
  GraphWorkbench,
  InspectorPanel,
  createGraphEditorRuntime,
  undoGraphEditorRuntime,
  type GraphEditorDocument,
  type GraphEditorRuntimeState,
  type GraphWorkbenchInspectorSchema,
  type InspectorFieldDefinition,
  type InspectorFieldValue,
} from "@moritzbrantner/graph-editor";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

// #156 (UI-008): inspector number and slider fields edit through the shared exact `NumericInput`,
// so an empty, incomplete, invalid or out-of-range draft never reaches the inspector values, and
// Apply (the one document/history commit) never receives a spurious 0 or NaN.

beforeAll(() => {
  // The Radix slider measures its thumb.
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserver {
      disconnect() {}
      observe() {}
      unobserve() {}
    },
  );
});
afterEach(cleanup);

function renderPanel(field: Partial<InspectorFieldDefinition>, readOnly = false) {
  const onValuesChange = vi.fn<(values: Record<string, InspectorFieldValue>) => void>();
  const onApply = vi.fn<(values: Record<string, InspectorFieldValue>) => void>();
  render(
    <InspectorPanel
      readOnly={readOnly}
      fields={[{ id: "amount", label: "Amount", type: "number", ...field }]}
      onValuesChange={(values) => onValuesChange(values)}
      onApply={onApply}
    />,
  );
  const committed = () => onValuesChange.mock.calls.map(([values]) => values.amount);
  return { onApply, committed };
}

function exactField(name = "Amount") {
  return screen.getByRole("spinbutton", { name }) as HTMLInputElement;
}

function type(input: HTMLInputElement, text: string) {
  // An input event, as typing produces; React also derives onChange from it.
  fireEvent.input(input, { target: { value: text } });
}

function expectNoSpuriousValues(values: unknown[]) {
  for (const value of values) {
    if (typeof value === "number") {
      expect(Number.isFinite(value)).toBe(true);
    }
  }
}

describe("InspectorPanel exact numeric fields (#156)", () => {
  test("clearing and retyping keeps the value until a new number is complete", () => {
    const { committed, onApply } = renderPanel({ value: 5 });
    const input = exactField();

    fireEvent.focus(input);
    type(input, "");
    expect(input.value).toBe("");
    expect(committed()).toEqual([]);
    type(input, "1");
    type(input, "12");
    fireEvent.blur(input);

    expect(committed()).toEqual([1, 12]);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledWith({ amount: 12 });
  });

  test("clearing a required field and leaving it reverts instead of committing 0", () => {
    const { committed, onApply } = renderPanel({ value: 5 });
    const input = exactField();

    fireEvent.focus(input);
    type(input, "");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.value).toBe("5");
    type(input, "");
    fireEvent.blur(input);

    expect(input.value).toBe("5");
    expect(committed()).toEqual([]);
    expect((screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(onApply).not.toHaveBeenCalled();
  });

  test("an optional field commits a clear as an empty draft; retyping commits the new value", () => {
    const { committed, onApply } = renderPanel({ value: 5, clearable: true });
    const input = exactField();

    fireEvent.focus(input);
    type(input, "");
    expect(committed()).toEqual([""]);
    expect(input.value).toBe("");
    type(input, "-");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("");
    type(input, "3");
    fireEvent.blur(input);

    expect(committed()).toEqual(["", 3]);
    fireEvent.focus(input);
    type(input, "");
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledWith({ amount: "" });
  });

  test("incomplete sign, decimal and exponent drafts are kept as text but never committed", () => {
    const { committed } = renderPanel({ value: 5 });
    const input = exactField();

    fireEvent.focus(input);
    for (const draft of ["-", "+", ".", "-.", "1e", "1e-"]) {
      type(input, draft);
      expect(input.value).toBe(draft);
    }
    expect(committed()).toEqual([]);

    type(input, "-");
    type(input, "-2");
    type(input, "-2.");
    type(input, "-2.5");
    fireEvent.blur(input);

    expect(committed()).toEqual([-2, -2.5]);
    expect(input.value).toBe("-2.5");
  });

  test("invalid and non-finite drafts are never committed and revert on Enter or blur", () => {
    const { committed } = renderPanel({ value: 5 });
    const input = exactField();

    fireEvent.focus(input);
    for (const draft of ["abc", "1,5", "NaN", "Infinity", "1e999", "--1"]) {
      type(input, draft);
      fireEvent.keyDown(input, { key: "Enter" });
      expect(input.value).toBe("5");
    }
    type(input, "abc");
    fireEvent.blur(input);

    expect(input.value).toBe("5");
    expect(committed()).toEqual([]);
  });

  test("out-of-range drafts are not committed while typing; Enter and blur commit the nearest bound", () => {
    const { committed } = renderPanel({ value: 5, min: 0, max: 10 });
    const input = exactField();

    fireEvent.focus(input);
    type(input, "20");
    expect(committed()).toEqual([]);
    fireEvent.keyDown(input, { key: "Enter" });
    type(input, "-4");
    fireEvent.blur(input);

    expect(committed()).toEqual([10, 0]);
    expect(input.getAttribute("aria-valuemin")).toBe("0");
    expect(input.getAttribute("aria-valuemax")).toBe("10");
  });

  test("Escape reverts an uncommitted draft to the authoritative value", () => {
    const { committed } = renderPanel({ value: 5, min: 0, max: 10 });
    const input = exactField();

    fireEvent.focus(input);
    for (const draft of ["", "-", "abc", "20"]) {
      type(input, draft);
      fireEvent.keyDown(input, { key: "Escape" });
      expect(input.value).toBe("5");
    }
    fireEvent.blur(input);

    expect(committed()).toEqual([]);
  });

  test("negative and fractional values commit exactly, without step quantization", () => {
    const { committed, onApply } = renderPanel({ value: 5, step: 10 });
    const input = exactField();

    fireEvent.focus(input);
    type(input, "-3.75");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.value).toBe("-3.75");
    type(input, "0.125");
    fireEvent.blur(input);

    expect(committed()).toEqual([-3.75, 0.125]);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(onApply).toHaveBeenCalledWith({ amount: 0.125 });
  });

  test("whole-number fields refuse fractional values instead of committing them", () => {
    const { committed } = renderPanel({ value: 2, min: 1, step: 1, integer: true });
    const input = exactField();

    fireEvent.focus(input);
    type(input, "3");
    type(input, "3.");
    type(input, "3.5");
    fireEvent.blur(input);
    expect(input.value).toBe("3");
    fireEvent.keyDown(input, { key: "ArrowUp", altKey: true });

    expect(committed()).toEqual([3, 4]);
  });

  test("read-only inspectors and read-only fields disable the exact field", () => {
    const { committed } = renderPanel({ value: 5 }, true);
    const input = exactField();

    expect(input.disabled).toBe(true);
    type(input, "9");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.value).toBe("5");
    expect(committed()).toEqual([]);
    cleanup();

    const field = renderPanel({ value: 5, readOnly: true });
    expect(exactField().disabled).toBe(true);
    expect(field.committed()).toEqual([]);
  });

  test("keeps the field id, label association and spinbutton metadata", () => {
    render(
      <InspectorPanel
        fields={[{ id: "amount", label: "Amount", type: "number", value: 5, min: 0 }]}
      />,
    );
    const input = exactField();

    expect(input.id).toBe("inspector-amount");
    expect(screen.getByText("Amount", { selector: "label" }).getAttribute("for")).toBe(
      "inspector-amount",
    );
    expect(input.getAttribute("aria-valuenow")).toBe("5");
    expect(input.getAttribute("aria-valuemin")).toBe("0");
  });

  test("an external value change replaces the field value and discards a stale draft", () => {
    let setExternal: (value: number) => void = () => {};
    function Host() {
      const [amount, setAmount] = React.useState<InspectorFieldValue>(5);
      setExternal = setAmount;
      return (
        <InspectorPanel
          fields={[{ id: "amount", label: "Amount", type: "number" }]}
          values={{ amount }}
          onValuesChange={(values) => setAmount(values.amount)}
        />
      );
    }
    render(<Host />);
    const input = exactField();

    fireEvent.focus(input);
    type(input, "-");
    expect(input.value).toBe("-");
    act(() => setExternal(42));

    expect(input.value).toBe("42");
    type(input, "42.5");
    act(() => setExternal(7));
    expect(input.value).toBe("7");
  });
});

describe("InspectorPanel slider fields (#156)", () => {
  function renderSlider(value: number, readOnly = false) {
    const onValuesChange = vi.fn<(values: Record<string, InspectorFieldValue>) => void>();
    render(
      <InspectorPanel
        readOnly={readOnly}
        fields={[
          { id: "amount", label: "Amount", type: "slider", min: 0, max: 100, step: 5, value },
        ]}
        onValuesChange={(values) => onValuesChange(values)}
      />,
    );
    return {
      slider: screen.getByRole("slider", { name: "Amount handle" }),
      input: exactField("Amount value"),
      committed: () => onValuesChange.mock.calls.map(([values]) => values.amount),
    };
  }

  test("an exact value reaches the slider without being quantized to its step", () => {
    const { slider, input, committed } = renderSlider(20);

    fireEvent.focus(input);
    type(input, "");
    type(input, "37.25");
    fireEvent.blur(input);

    expect(committed()).toEqual([37.25]);
    expect(input.value).toBe("37.25");
    expect(slider.getAttribute("aria-valuenow")).toBe("37.25");
  });

  test("the slider's coarse value reaches the exact field as the same accepted value", () => {
    const { slider, input, committed } = renderSlider(20);

    fireEvent.keyDown(slider, { key: "ArrowRight" });

    expect(committed()).toEqual([25]);
    expect(input.value).toBe("25");
    expect(slider.getAttribute("aria-valuenow")).toBe("25");
  });

  test("an incomplete or out-of-range exact draft leaves the slider at the accepted value", () => {
    const { slider, input, committed } = renderSlider(20);

    fireEvent.focus(input);
    type(input, "");
    type(input, "-");
    type(input, "500");

    expect(committed()).toEqual([]);
    expect(slider.getAttribute("aria-valuenow")).toBe("20");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("20");
  });

  test("a read-only inspector disables both the slider and the exact field", () => {
    const { slider, input, committed } = renderSlider(20, true);

    expect(document.getElementById("inspector-amount-slider")?.hasAttribute("data-disabled")).toBe(
      true,
    );
    expect(input.disabled).toBe(true);
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(committed()).toEqual([]);
  });
});

describe("GraphWorkbench inspector numeric fields reach history exactly (#156)", () => {
  type WeightData = { weight?: number };

  const initialDocument: GraphEditorDocument<WeightData> = {
    nodes: [{ id: "a", label: "A", x: 0, y: 0, data: { weight: 5 } }],
    edges: [],
  };

  const inspectorSchema: GraphWorkbenchInspectorSchema<WeightData> = {
    getNodeSections: (node) => [
      {
        id: "general",
        title: "General",
        fields: [
          {
            id: "weight",
            label: "Weight",
            type: "number",
            min: -10,
            max: 10,
            value: node.data?.weight,
          },
        ],
      },
    ],
    applyNodeValues: (node, values) => ({
      data: {
        ...node.data,
        weight: typeof values.weight === "number" ? values.weight : undefined,
      },
    }),
  };

  function renderWorkbench() {
    const runtimeRef: { current: GraphEditorRuntimeState<WeightData> | null } = { current: null };
    const documents: Array<GraphEditorDocument<WeightData>> = [];

    function Harness() {
      const [runtime, setRuntime] = React.useState(() =>
        createGraphEditorRuntime<WeightData>({
          initialDocument,
          initialSelection: { nodeIds: ["a"], edgeIds: [] },
        }),
      );
      runtimeRef.current = runtime;
      return (
        <GraphWorkbench
          runtime={runtime}
          inspectorSchema={inspectorSchema}
          onRuntimeChange={(next) => {
            documents.push(next.document);
            setRuntime(next);
          }}
        />
      );
    }

    render(<Harness />);
    const weight = () => runtimeRef.current!.document.nodes[0]?.data?.weight;
    const emittedWeights = () => documents.map((document) => document.nodes[0]?.data?.weight);
    return { runtimeRef, weight, emittedWeights };
  }

  test("drafts never reach the document; each Apply records exactly one accepted value", () => {
    const { runtimeRef, weight, emittedWeights } = renderWorkbench();
    const input = exactField("Weight");
    const apply = () => fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    // Cleared, incomplete, invalid and out-of-range drafts: nothing to apply, nothing emitted.
    fireEvent.focus(input);
    for (const draft of ["", "-", ".", "abc", "NaN", "1e999"]) {
      type(input, draft);
    }
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);
    expect(input.value).toBe("5");
    expect((screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(emittedWeights()).toEqual([]);

    // A negative fraction typed through a cleared field, then Enter and Apply.
    fireEvent.focus(input);
    type(input, "");
    type(input, "-");
    type(input, "-2.");
    type(input, "-2.5");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(emittedWeights()).toEqual([]);
    act(apply);
    expect(weight()).toBe(-2.5);

    // An out-of-range value commits its bound on blur.
    fireEvent.focus(input);
    type(input, "");
    type(input, "40");
    fireEvent.blur(input);
    expect(input.value).toBe("10");
    act(apply);
    expect(weight()).toBe(10);

    expect(emittedWeights().filter((value) => value !== 5)).toEqual([-2.5, 10]);
    expectNoSpuriousValues(emittedWeights());
    expect(emittedWeights()).not.toContain(0);

    // History holds exactly the applied values.
    const undone: unknown[] = [];
    let runtime = runtimeRef.current!;
    while (runtime.canUndo) {
      runtime = undoGraphEditorRuntime(runtime);
      undone.push(runtime.document.nodes[0]?.data?.weight);
    }
    expect(undone).toEqual([-2.5, 5]);
  });
});
