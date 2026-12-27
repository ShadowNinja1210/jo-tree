import { projectActivity } from "@/lib/activity";
import { apiRoute } from "@/lib/api";

type Params = { projectKey: string };

export const GET = apiRoute<Params>((_request, { projectKey }) => projectActivity(projectKey));
