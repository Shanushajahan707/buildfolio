import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DocBlocks } from "@/components/docs/DocBlocks";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { ApiExplorer } from "@/components/docs/ApiExplorer";
import { emptyDocBlock } from "@/components/admin/docs/DocBlockEditor";
import { extractToc, headingAnchorId } from "@/lib/docs-utils";
import type { DocBlock } from "@/types/documentation";
import type { PublicApiDocs, PublicApiEndpoint } from "@/types/documentation";

describe("docs-utils", () => {
  it("generates stable heading anchors", () => {
    expect(headingAnchorId("Hello World!")).toBe("hello-world");
    expect(headingAnchorId("  API  Reference  ")).toBe("api-reference");
  });

  it("extracts a table of contents from heading blocks", () => {
    const blocks: DocBlock[] = [
      { id: "1", type: "heading", text: "Intro", level: 2 },
      { id: "2", type: "paragraph", text: "text" },
      { id: "3", type: "heading", text: "Deep Dive", level: 3 },
      { id: "4", type: "heading", text: "Intro" },
    ];
    const toc = extractToc(blocks);
    expect(toc).toEqual([
      { id: "intro", label: "Intro", depth: 2 },
      { id: "deep-dive", label: "Deep Dive", depth: 3 },
      { id: "intro-2", label: "Intro", depth: 2 },
    ]);
  });
});

describe("DocBlocks", () => {
  it("renders paragraphs, headings and lists", () => {
    const blocks: DocBlock[] = [
      { id: "h", type: "heading", text: "Section", level: 2 },
      { id: "p", type: "paragraph", text: "Hello **world**" },
      { id: "l", type: "list", ordered: true, items: ["one", "two"] },
    ];
    render(<DocBlocks blocks={blocks} projectSlug="demo" />);
    expect(screen.getByRole("heading", { name: /Section/ })).toBeInTheDocument();
    expect(screen.getByText(/Hello/)).toBeInTheDocument();
    expect(screen.getByText("one")).toBeInTheDocument();
  });

  it("renders tables responsively", () => {
    const blocks: DocBlock[] = [
      {
        id: "t",
        type: "table",
        table: { headers: ["Name", "Value"], rows: [["a", "1"]] },
      },
    ];
    render(<DocBlocks blocks={blocks} projectSlug="demo" />);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Name")).toBeInTheDocument();
  });

  it("renders callouts, quotes, links and dividers", () => {
    const blocks: DocBlock[] = [
      { id: "c", type: "callout", text: "Note this", tone: "warning" },
      { id: "q", type: "quote", text: "Be kind", author: "A" },
      { id: "k", type: "link", label: "Docs", url: "https://example.com" },
      { id: "d", type: "divider" },
    ];
    render(<DocBlocks blocks={blocks} projectSlug="demo" />);
    expect(screen.getByText(/Note this/)).toBeInTheDocument();
    expect(screen.getByText(/Be kind/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Docs/ });
    expect(link).toHaveAttribute("href", "https://example.com");
  });

  it("does not render unsafe link schemes", () => {
    const blocks: DocBlock[] = [
      { id: "k", type: "link", label: "Bad", url: "javascript:alert(1)" },
    ];
    render(<DocBlocks blocks={blocks} projectSlug="demo" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Bad")).toBeInTheDocument();
  });
});

describe("CodeBlock", () => {
  it("copies code to the clipboard", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CodeBlock code="const x = 1;" language="ts" />);
    fireEvent.click(screen.getByRole("button", { name: /copy/i }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("const x = 1;"));
  });
});

function apiEndpoint(overrides: Partial<PublicApiEndpoint> = {}): PublicApiEndpoint {
  return {
    id: "ep-1",
    group: "Widgets",
    name: "Get widget",
    description: null,
    method: "GET",
    path: "/widgets/{id}",
    authenticationRequired: false,
    deprecated: false,
    tags: [],
    parameters: [
      {
        id: "p1",
        name: "id",
        location: "path",
        description: null,
        required: true,
        type: "string",
        example: "42",
      },
    ],
    requestBodyDescription: null,
    exampleRequest: null,
    exampleResponse: null,
    responses: [{ status: 200, description: null, body: null }],
    executable: true,
    ...overrides,
  };
}

function apiDocs(endpoints: PublicApiEndpoint[]): PublicApiDocs {
  return {
    enabled: true,
    title: "API",
    description: null,
    baseUrl: "https://api.example.com",
    authentication: null,
    securityNotes: null,
    globalHeaders: [],
    environments: [
      {
        id: "env-1",
        name: "Production",
        baseUrl: "https://api.example.com",
        description: null,
        isDefault: true,
      },
    ],
    endpoints,
  };
}

describe("ApiExplorer", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  it("disables execution when the endpoint is not executable", () => {
    const api = apiDocs([apiEndpoint({ executable: false })]);
    render(<ApiExplorer api={api} projectSlug="demo" />);
    expect(screen.getAllByText("Get widget").length).toBeGreaterThan(0);
    expect(screen.getByText(/execution is disabled/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /send request/i }),
    ).not.toBeInTheDocument();
  });

  it("validates required path parameters before executing", async () => {
    const api = apiDocs([apiEndpoint()]);
    render(<ApiExplorer api={api} projectSlug="demo" />);
    const pathInput = screen.getByPlaceholderText("42");
    fireEvent.change(pathInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /execute|send/i }));
    await waitFor(() =>
      expect(screen.getByText(/missing required path parameter/i)).toBeInTheDocument(),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("executes a GET request and shows the response", async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: { entries: () => [["content-type", "application/json"]] },
      text: async () => JSON.stringify({ ok: true }),
    } as unknown as Response);
    const api = apiDocs([apiEndpoint()]);
    render(<ApiExplorer api={api} projectSlug="demo" />);
    fireEvent.click(screen.getByRole("button", { name: /execute|send/i }));
    await waitFor(() =>
      expect(screen.getByText(/200/)).toBeInTheDocument(),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("https://api.example.com/widgets/42"),
      expect.objectContaining({ method: "GET", credentials: "omit" }),
    );
  });

  it("routes requests to the site's own API through /api-proxy", async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      statusText: "OK",
      headers: { entries: () => [["content-type", "application/json"]] },
      text: async () => JSON.stringify({ ok: true }),
    } as unknown as Response);
    const api = apiDocs([
      apiEndpoint({ path: "/api/public/widgets/{id}" }),
    ]);
    api.environments = [
      {
        id: "env-local",
        name: "Sandbox",
        baseUrl: "http://localhost:4000",
        description: null,
        isDefault: true,
      },
    ];
    render(<ApiExplorer api={api} projectSlug="demo" />);
    fireEvent.click(screen.getByRole("button", { name: /execute|send/i }));
    await waitFor(() =>
      expect(screen.getByText(/200/)).toBeInTheDocument(),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api-proxy/public/widgets/42",
      expect.objectContaining({ method: "GET", credentials: "omit" }),
    );
  });

  it("shows an error state when the request fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const api = apiDocs([apiEndpoint()]);
    render(<ApiExplorer api={api} projectSlug="demo" />);
    fireEvent.click(screen.getByRole("button", { name: /execute|send/i }));
    await waitFor(() =>
      expect(screen.getByText(/blocked|failed/i)).toBeInTheDocument(),
    );
  });
});

describe("admin doc block factory", () => {
  it("creates a valid empty block for every type", () => {
    const types = [
      "heading",
      "paragraph",
      "code",
      "image",
      "gallery",
      "callout",
      "list",
      "table",
      "quote",
      "link",
      "divider",
      "endpoint-reference",
    ] as const;
    for (const type of types) {
      const created = emptyDocBlock(type);
      expect(created.type).toBe(type);
      expect(created.id).toBeTruthy();
    }
  });
});
