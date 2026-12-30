import mongoose, { type InferSchemaType, type Model } from "mongoose";
import { HUES } from "@/lib/hues";
import { DEFAULT_TYPE, TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from "@/lib/ticket-fields";

const projectSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    repo: { type: String, default: "" }, // GitHub "owner/name", or empty
    icon: String, // only when chosen by hand; otherwise it follows the name
    image: String, // where its picture is in Vercel Blob, if it has one
    hue: { type: String, enum: HUES }, // its colour; projects made before this have none
    group: String, // the named group it is listed under; most have none
    // Its own names for the columns. Only for display: tickets still store the stage itself.
    stageNames: {
      seed: String,
      sapling: String,
      growing: String,
      tree: String,
      pruning: String,
      flowering: String,
      dormant: String,
      fallen: String,
    },
    // The stages it uses, in order. Empty means the four every project has.
    stages: { type: [String], enum: TICKET_STATUSES, default: undefined },
    treeNames: Boolean, // false shows Idea, To do and so on instead of Seed, Sapling
    // Number of the newest ticket. Only goes up, so keys are never reused.
    lastTicketNumber: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const ticketSchema = new mongoose.Schema(
  {
    projectKey: { type: String, required: true, index: true },
    number: { type: Number, required: true },
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    status: { type: String, enum: TICKET_STATUSES, default: "seed" },
    priority: { type: String, enum: TICKET_PRIORITIES, default: "medium" },
    type: { type: String, enum: TICKET_TYPES, default: DEFAULT_TYPE },
  },
  { timestamps: true },
);

const commentSchema = new mongoose.Schema(
  {
    projectKey: { type: String, required: true, index: true },
    ticketKey: { type: String, required: true, index: true },
    body: { type: String, required: true },
  },
  { timestamps: true },
);

// A file on a ticket. The file itself is in Vercel Blob at `pathname`.
const attachmentSchema = new mongoose.Schema(
  {
    projectKey: { type: String, required: true, index: true },
    ticketKey: { type: String, required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    size: { type: Number, required: true },
    pathname: { type: String, required: true },
    ready: { type: Boolean, default: false }, // false until the upload is confirmed
  },
  { timestamps: true },
);

// Wrong passwords from one address. MongoDB removes a row once it expires.
const loginAttemptSchema = new mongoose.Schema({
  ip: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expires: { type: Date, required: true, expires: 0 },
});

type LoginAttemptDoc = InferSchemaType<typeof loginAttemptSchema>;
type AttachmentDoc = InferSchemaType<typeof attachmentSchema>;
type CommentDoc = InferSchemaType<typeof commentSchema>;
type ProjectDoc = InferSchemaType<typeof projectSchema>;
type TicketDoc = InferSchemaType<typeof ticketSchema>;

// Reuse compiled models when Next.js reloads this module in development.
export const Project =
  (mongoose.models.Project as Model<ProjectDoc>) ?? mongoose.model("Project", projectSchema);
export const LoginAttempt =
  (mongoose.models.LoginAttempt as Model<LoginAttemptDoc>) ??
  mongoose.model("LoginAttempt", loginAttemptSchema);
export const Attachment =
  (mongoose.models.Attachment as Model<AttachmentDoc>) ??
  mongoose.model("Attachment", attachmentSchema);
export const Comment =
  (mongoose.models.Comment as Model<CommentDoc>) ?? mongoose.model("Comment", commentSchema);
export const Ticket =
  (mongoose.models.Ticket as Model<TicketDoc>) ?? mongoose.model("Ticket", ticketSchema);
