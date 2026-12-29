//! The MCP server itself: which tools exist and what they do.

use rmcp::{handler::server::wrapper::Parameters, schemars, tool, tool_handler, tool_router};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::api::{Api, project_key, ticket_key};

/// The server. It stores nothing itself: every tool asks JoTree.
#[derive(Clone)]
pub struct JoTree {
    // A `Result` rather than an `Api`: if the setup is wrong, the server still
    // starts, and each tool explains what is missing.
    api: Result<Api, String>,
}

impl JoTree {
    pub fn new(api: Result<Api, String>) -> Self {
        Self { api }
    }

    fn api(&self) -> Result<&Api, String> {
        // `Clone::clone` turns the borrowed error into an owned `String`.
        self.api.as_ref().map_err(Clone::clone)
    }
}

// These enums become the list of allowed values in each tool's input schema.
// `rename_all` writes `Seed` as "seed", which is what the API expects.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, schemars::JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum Status {
    Seed,
    Sapling,
    Growing,
    Tree,
    // The four below exist only in projects that have turned them on.
    Pruning,
    Flowering,
    Dormant,
    Fallen,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, schemars::JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum Priority {
    Low,
    Medium,
    High,
    // `lowercase` above turns this into "veryhigh", with no space or underscore.
    VeryHigh,
    Highest,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, schemars::JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum TicketType {
    Bug,
    Story,
    Task,
    Feature,
}

// The `///` comments on these fields are sent to Claude as their descriptions.
// An `Option` field may be left out; `skip_serializing_if` then leaves it out of
// the JSON sent to JoTree too.

#[derive(Deserialize, schemars::JsonSchema)]
pub struct CreateProjectParams {
    /// Short key used in ticket keys: 2-10 capitals or digits, e.g. JT.
    pub key: String,
    pub name: String,
    pub description: Option<String>,
    /// GitHub repository as owner/name, to show commits on tickets.
    pub repo: Option<String>,
}

#[derive(Deserialize, schemars::JsonSchema)]
pub struct ListTicketsParams {
    /// Project key, e.g. JT.
    pub project: String,
    /// Only tickets in this column. Seed = idea, sapling = to do,
    /// growing = in progress, tree = done. A project may also have pruning = review,
    /// flowering = testing, dormant = on hold and fallen = dropped.
    pub status: Option<Status>,
}

#[derive(Deserialize, schemars::JsonSchema)]
pub struct GetTicketParams {
    /// Ticket key, e.g. JT-8.
    pub ticket: String,
}

#[derive(Deserialize, Serialize, schemars::JsonSchema)]
pub struct TicketFields {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// Seed = idea, sapling = to do, growing = in progress, tree = done. Pruning = review,
    /// flowering = testing, dormant = on hold and fallen = dropped work only where the
    /// project has that stage; `list_projects` shows each project's stages.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub status: Option<Status>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub priority: Option<Priority>,
    /// What kind of work it is. A new ticket is a task unless told otherwise.
    // `type` is a keyword in Rust, so the field is `kind` here and "type" in JSON.
    #[serde(rename = "type", skip_serializing_if = "Option::is_none")]
    pub kind: Option<TicketType>,
}

#[derive(Deserialize, schemars::JsonSchema)]
pub struct CreateTicketParams {
    /// Project key, e.g. JT.
    pub project: String,
    pub title: String,
    // `flatten` puts these fields next to `title`, not in a nested object.
    #[serde(flatten)]
    pub fields: TicketFields,
}

#[derive(Deserialize, schemars::JsonSchema)]
pub struct UpdateTicketParams {
    /// Ticket key, e.g. JT-8.
    pub ticket: String,
    pub title: Option<String>,
    #[serde(flatten)]
    pub fields: TicketFields,
}

#[derive(Deserialize, schemars::JsonSchema)]
pub struct AddCommentParams {
    /// Ticket key, e.g. JT-8.
    pub ticket: String,
    /// The comment text.
    pub body: String,
}

/// Every tool answers with JSON text, or with an error Claude can read.
type Reply = Result<String, String>;

fn text(value: Value) -> Reply {
    Ok(value.to_string())
}

/// The ticket fields that were given, plus the title, as one JSON object.
fn ticket_body(title: Option<String>, fields: TicketFields) -> Value {
    let mut body = json!(fields);
    if let Some(title) = title {
        body["title"] = json!(title);
    }
    body
}

#[tool_router]
impl JoTree {
    #[tool(
        description = "Check that the JoTree MCP server is reachable.",
        annotations(read_only_hint = true)
    )]
    fn ping(&self) -> String {
        "pong".to_string()
    }

    #[tool(
        description = "List all JoTree projects.",
        annotations(read_only_hint = true)
    )]
    async fn list_projects(&self) -> Reply {
        text(self.api()?.get("/api/projects").await?)
    }

    #[tool(
        description = "Create a JoTree project.",
        annotations(destructive_hint = false)
    )]
    async fn create_project(&self, Parameters(input): Parameters<CreateProjectParams>) -> Reply {
        let mut body = json!({"key": project_key(&input.key)?, "name": input.name});
        if let Some(description) = input.description {
            body["description"] = json!(description);
        }
        if let Some(repo) = input.repo {
            body["repo"] = json!(repo);
        }
        text(self.api()?.post("/api/projects", body).await?)
    }

    #[tool(
        description = "List the tickets of one project, optionally only one column.",
        annotations(read_only_hint = true)
    )]
    async fn list_tickets(&self, Parameters(input): Parameters<ListTicketsParams>) -> Reply {
        let mut path = format!("/api/projects/{}/tickets", project_key(&input.project)?);
        if let Some(status) = input.status {
            // `json!` gives the lowercase name; `as_str` takes it out of the quotes.
            let name = json!(status);
            path = format!("{path}?status={}", name.as_str().unwrap_or_default());
        }
        text(self.api()?.get(&path).await?)
    }

    #[tool(
        description = "Read one ticket, with its comments.",
        annotations(read_only_hint = true)
    )]
    async fn get_ticket(&self, Parameters(input): Parameters<GetTicketParams>) -> Reply {
        let path = format!("/api/tickets/{}", ticket_key(&input.ticket)?);
        let api = self.api()?;
        let mut ticket = api.get(&path).await?;
        ticket["comments"] = api.get(&format!("{path}/comments")).await?;
        text(ticket)
    }

    #[tool(
        description = "Create a ticket. It starts in Seed, as a medium priority task, unless told otherwise.",
        annotations(destructive_hint = false)
    )]
    async fn create_ticket(&self, Parameters(input): Parameters<CreateTicketParams>) -> Reply {
        let path = format!("/api/projects/{}/tickets", project_key(&input.project)?);
        let body = ticket_body(Some(input.title), input.fields);
        text(self.api()?.post(&path, body).await?)
    }

    #[tool(
        description = "Change a ticket's title, description, status, priority or type. Fields left out stay as they are."
    )]
    async fn update_ticket(&self, Parameters(input): Parameters<UpdateTicketParams>) -> Reply {
        let path = format!("/api/tickets/{}", ticket_key(&input.ticket)?);
        let body = ticket_body(input.title, input.fields);
        text(self.api()?.patch(&path, body).await?)
    }

    #[tool(
        description = "Add a comment to a ticket.",
        annotations(destructive_hint = false)
    )]
    async fn add_comment(&self, Parameters(input): Parameters<AddCommentParams>) -> Reply {
        let path = format!("/api/tickets/{}/comments", ticket_key(&input.ticket)?);
        let body = json!({"body": input.body});
        text(self.api()?.post(&path, body).await?)
    }
}

#[tool_handler(name = "jotree", instructions = "Tools for the JoTree ticket board.")]
impl rmcp::ServerHandler for JoTree {}
