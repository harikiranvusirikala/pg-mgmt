import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GoogleTagManager, tagManagerScript } from "./google-tag-manager";

describe("GoogleTagManager", () => {
  it("draws nothing without a container", () => {
    expect(render(<GoogleTagManager id={undefined} />).container.innerHTML).toBe("");
  });

  it("loads the container, and not when the address carries returnTo", () => {
    const script = tagManagerScript("GTM-ABC123");
    expect(script.startsWith("if(!new URLSearchParams(location.search).has('returnTo'))")).toBe(true);
    expect(script).toContain(`'dataLayer',"GTM-ABC123")`);
    expect(script).toContain("https://www.googletagmanager.com/gtm.js?id=");
  });
});
