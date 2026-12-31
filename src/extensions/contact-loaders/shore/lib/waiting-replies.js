import { r, createLoaders } from "../../../../server/models";
import { getUserTodos } from "../../../../server/api/user";
import { resolvers as assignmentResolvers } from "../../../../server/api/assignment";

// POST /integrations/shore/v1/:organizationId/waiting-replies
//
// How many texts are waiting for one person's reply, for the count in Shore's
// sidebar. It's the sum of "unrepliedCount" on the person's to-do page
// (src/containers/TexterTodoList.jsx), computed by the same functions, so the
// two always agree. It's a POST only to keep the email out of URLs: nothing
// changes, and unlike the GraphQL `todos` field it doesn't clear the person's
// notifications.

// The same filter as unrepliedCount in TexterTodoList.jsx.
const UNREPLIED_FILTER = {
  messageStatus: "needsResponse",
  isOptedOut: false,
  validTimezone: true
};

export function parseWaitingRepliesBody(rawBody) {
  let body;
  try {
    body = JSON.parse(rawBody.toString("utf8"));
  } catch (err) {
    return { error: "invalid_json" };
  }
  const email = body && typeof body.email === "string" ? body.email.trim() : "";
  return email ? { email } : { error: "invalid_email" };
}

// Spoke doesn't require emails to be unique, so this can be several accounts.
async function findMemberIds(email, organizationId) {
  const rows = await r
    .knex("user")
    .join("user_organization", "user_organization.user_id", "user.id")
    .where("user_organization.organization_id", organizationId)
    .whereRaw('lower("user"."email") = lower(?)', [email])
    .distinct("user.id");
  return rows.map(row => row.id);
}

const sum = numbers => numbers.reduce((a, b) => a + b, 0);

export async function countWaitingReplies({ email, organizationId }) {
  const loaders = createLoaders();
  const countForMember = async id => {
    // Reads only contacts awaiting a reply, so campaigns and texting hours are
    // loaded only for assignments that have some.
    const assignments = await getUserTodos(
      { id },
      { organizationId },
      {
        queryFilter: query =>
          query.where(
            "campaign_contact.message_status",
            UNREPLIED_FILTER.messageStatus
          )
      }
    );
    return sum(
      await Promise.all(
        assignments.map(assignment =>
          assignmentResolvers.Assignment.contactsCount(
            assignment,
            { contactsFilter: UNREPLIED_FILTER },
            { loaders }
          )
        )
      )
    );
  };
  const memberIds = await findMemberIds(email, organizationId);
  return sum(await Promise.all(memberIds.map(countForMember)));
}

export function waitingRepliesHandler() {
  return async (req, res) => {
    const parsed = parseWaitingRepliesBody(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    try {
      const waitingReplies = await countWaitingReplies({
        email: parsed.email,
        organizationId: Number(req.shore.organization.id)
      });
      return res.json({ waitingReplies });
    } catch (err) {
      // Never the message: it can include the query's values (the email).
      console.error(
        "shore: waiting-replies error",
        JSON.stringify({ name: err && err.name, code: err && err.code })
      );
      return res.status(500).json({ error: "internal_error" });
    }
  };
}
