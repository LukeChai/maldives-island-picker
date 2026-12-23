import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "./App";

describe("island picker workbench", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("renders the map and responds to a no-result search", () => {
    render(<App />);

    expect(
      screen.getByRole("img", { name: /马尔代夫度假岛分布图/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("沿着环礁，缩小选择")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("搜索岛屿、酒店、环礁"), {
      target: { value: "没有这座岛" },
    });

    expect(screen.getByText("没有完全符合的岛")).toBeInTheDocument();
    expect(screen.getByText("0 座岛")).toBeInTheDocument();
  });
});
