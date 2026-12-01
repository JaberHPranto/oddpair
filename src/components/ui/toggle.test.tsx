import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Toggle } from "./toggle";

describe("Toggle", () => {
  it("exposes its state as an accessible switch", () => {
    render(<Toggle checked label="Sounds" onCheckedChange={vi.fn()} />);
    const toggle = screen.getByRole("switch", { name: "Sounds" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
  });

  it("reports the flipped value when clicked", () => {
    const onChange = vi.fn();
    render(
      <Toggle checked={false} label="Haptics" onCheckedChange={onChange} />
    );
    fireEvent.click(screen.getByRole("switch", { name: "Haptics" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
