import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Markdown } from "./markdown";

describe("Markdown", () => {
  afterEach(cleanup);

  it("renders the safe subset and never raw HTML", () => {
    const { container } = render(
      <Markdown
        text={
          "**New:** try *Story Spark*.\n\n- one\n- two\n\n[Docs](https://example.com) <script>x</script>"
        }
      />
    );
    expect(screen.getByText("New:").tagName).toBe("STRONG");
    expect(screen.getByText("Story Spark").tagName).toBe("EM");
    expect(container.querySelectorAll("li")).toHaveLength(2);
    expect(
      screen.getByRole("link", { name: "Docs" }).getAttribute("href")
    ).toBe("https://example.com");
    expect(container.querySelector("script")).toBeNull();
  });

  it("ignores javascript links", () => {
    render(<Markdown text="[bad](javascript:alert(1))" />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
