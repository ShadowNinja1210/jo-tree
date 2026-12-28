import { apiRoute } from "@/lib/api";
import { openProjectImage } from "@/lib/project-image";

/** For the app, which signs in with a token. */
export const GET = apiRoute<{ projectKey: string }>((_request, { projectKey }) => openProjectImage(projectKey));
