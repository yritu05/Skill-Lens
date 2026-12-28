import {type RouteConfig, index, route} from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("/auth", "routes/auth.tsx"),
    route('/upload', 'routes/upload.tsx'),
    route('/builder', 'routes/builder.tsx'),
    route('/assistant', 'routes/assistant.tsx'),
    route('/api/ollama', 'routes/api.ollama.ts'),
    route('/api/jobs', 'routes/api.jobs.ts'),
    route("/resume/:id", "routes/resume.tsx"),
    route("/wipe", "routes/wipe.tsx"),
] satisfies RouteConfig;
