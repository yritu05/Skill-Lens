import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";

const DEFAULT_ENDPOINT = "http://localhost:11434";

export async function loader({ request }: LoaderFunctionArgs) {
    const url = new URL(request.url);
    const action = url.searchParams.get("action");
    const ep = (url.searchParams.get("endpoint") || DEFAULT_ENDPOINT).replace(/\/$/, "");

    if (action === "tags" || action === "version") {
        try {
            const res = await fetch(`${ep}/api/${action}`);
            if (!res.ok) return Response.json({ error: `Ollama ${res.status}` }, { status: res.status });
            return Response.json(await res.json());
        } catch (err: any) {
            return Response.json({ error: err?.message || "Ollama unreachable" }, { status: 502 });
        }
    }
    return Response.json({ status: "Ollama proxy active" });
}

export async function action({ request }: ActionFunctionArgs) {
    if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405 });

    try {
        const url = new URL(request.url);
        const actionParam = url.searchParams.get("action");
        const body = await request.json();
        const { endpoint, payload, apiPath } = body;
        const ep = (endpoint || DEFAULT_ENDPOINT).replace(/\/$/, "");
        if (!payload) return Response.json({ error: "Missing payload" }, { status: 400 });

        let targetPath = "/api/chat";
        if (apiPath) {
            targetPath = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
        } else if (actionParam === "embeddings") {
            targetPath = "/api/embeddings";
        } else if (actionParam === "embed") {
            targetPath = "/api/embed";
        } else if (actionParam === "generate") {
            targetPath = "/api/generate";
        }

        const res = await fetch(`${ep}${targetPath}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: request.signal,
        });

        if (!res.ok) return Response.json({ error: await res.text() }, { status: res.status });

        // Non-streaming JSON response (embeddings, non-streaming chat)
        if (payload.stream === false || targetPath.includes("embed") || targetPath.includes("embeddings")) {
            const data = await res.json();
            return Response.json(data);
        }

        const upstream = res.body;
        if (!upstream) {
            return new Response("", { status: 200 });
        }

        const reader = upstream.getReader();
        const stream = new ReadableStream({
            async pull(controller) {
                try {
                    const { done, value } = await reader.read();
                    if (done) {
                        controller.close();
                        return;
                    }
                    controller.enqueue(value);
                } catch (err) {
                    controller.error(err);
                }
            },
            async cancel() {
                await reader.cancel().catch(() => {});
            },
        });

        return new Response(stream, {
            headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "Transfer-Encoding": "chunked",
                "Cache-Control": "no-cache",
            },
        });
    } catch (err: any) {
        return Response.json({ error: err?.message || "Proxy error" }, { status: 500 });
    }
}
