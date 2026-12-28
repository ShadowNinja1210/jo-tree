import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db";
import { Attachment, Comment, LoginAttempt, Project, Ticket } from "@/lib/models";

export async function clearTestDatabase() {
  await connectDatabase();
  if (mongoose.connection.name !== "jotree_test") {
    throw new Error("Refusing to clear a database that is not jotree_test");
  }
  await Promise.all([Attachment.deleteMany({}), Project.deleteMany({}), Ticket.deleteMany({}), Comment.deleteMany({}), LoginAttempt.deleteMany({})]);
}

type Handler<P> = (request: Request, context: { params: Promise<P> }) => Promise<Response>;

export async function call<P>(
  handler: Handler<P>,
  { method = "GET", params = {} as P, body = undefined as unknown, query = "" } = {},
) {
  const request = new Request(`http://test/api${query}`, {
    method,
    headers: { authorization: "Bearer test-token" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve(params) });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}
