import { httpRouter } from "convex/server";
import { addN8nRoutes } from "../src/contexts/notifications/presentation/n8n.routes";

const http = httpRouter();
addN8nRoutes(http);

export default http;
