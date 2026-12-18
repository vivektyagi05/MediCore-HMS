import { API_ROUTE_MOUNTS, APP_INLINE_ENDPOINTS } from "../routes/mountRegistry.js";

const normalizePath = (base, routePath) => {
  const cleanBase = base === "/" ? "" : base.replace(/\/+$/, "");
  const cleanRoute = routePath === "/" ? "" : routePath.startsWith("/") ? routePath : `/${routePath}`;
  return `/api${cleanBase}${cleanRoute}`;
};

const summarizeAuthHandlers = (handlers = []) => {
  let authN = "none";
  const roles = new Set();
  const permissionKeys = new Set();
  let requiresApprovedDoctor = false;
  let rateLimited = false;

  for (const fn of handlers) {
    if (!fn) continue;
    const meta = fn.authMeta;
    if (meta?.authN === "required") authN = "required";
    else if (meta?.authN === "optional" && authN === "none") authN = "optional";

    if (Array.isArray(meta?.roles)) {
      meta.roles.forEach((r) => roles.add(r));
    }
    if (meta?.permissionKey) permissionKeys.add(meta.permissionKey);
    if (meta?.requiresApprovedDoctor) requiresApprovedDoctor = true;

    const fnName = String(fn.name || "");
    if (fnName === "rateLimitMiddleware" || fnName.includes("Limiter")) rateLimited = true;
  }

  return {
    authN,
    roles: [...roles],
    permissionKey: permissionKeys.size ? [...permissionKeys].join(", ") : null,
    requiresApprovedDoctor,
    rateLimited,
  };
};

const walkRouter = (router, basePath, tag, inheritedHandlers = [], out = []) => {
  const stack = router?.stack || [];
  let runningRouterHandlers = [...inheritedHandlers];

  for (const layer of stack) {
    if (layer.route) {
      const routeHandlers = (layer.route.stack || []).map((s) => s.handle);
      const auth = summarizeAuthHandlers([...runningRouterHandlers, ...routeHandlers]);
      const paths = Array.isArray(layer.route.path) ? layer.route.path : [layer.route.path];
      const methods = Object.keys(layer.route.methods || {})
        .filter((m) => layer.route.methods[m] && m !== "_all")
        .map((m) => m.toUpperCase());

      for (const p of paths) {
        const fullPath = normalizePath(basePath, String(p));
        for (const method of methods) {
          out.push({
            method,
            fullPath,
            tag,
            ...auth,
          });
        }
      }
    } else if (layer.handle?.stack) {
      walkRouter(layer.handle, basePath, tag, runningRouterHandlers, out);
    } else if (typeof layer.handle === "function") {
      runningRouterHandlers.push(layer.handle);
    }
  }
  return out;
};

export function collectRegisteredApiRoutes() {
  const collected = [...APP_INLINE_ENDPOINTS.map((e) => ({ ...e, rateLimited: false }))];
  for (const mount of API_ROUTE_MOUNTS) {
    walkRouter(mount.router, mount.basePath, mount.tag, [], collected);
  }
  return collected;
}
