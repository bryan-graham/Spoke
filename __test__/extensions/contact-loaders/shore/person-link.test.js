import { r } from "../../../../src/server/models";
import {
  setupTest,
  cleanupTest,
  createStartedCampaign,
  runGql,
  updateOrganizationFeatures,
  updateUserRoles
} from "../../../test_helpers";
import { shorePersonUrl } from "../../../../src/extensions/contact-loaders/shore/lib/person-link";

const PERSON = "7f3c2a10-9b1e-4d4a-8c55-1e2f3a4b5c6d";
const URL = `https://shore.test/o/gotv/people/${PERSON}`;
const FEATURES = {
  SHORE_URL: "https://shore.test/",
  SHORE_CAMPAIGN: "gotv",
  SHORE_INTEGRATION_KEY: "k".repeat(40)
};

const hadLoaders = "CONTACT_LOADERS" in global;
const savedLoaders = global.CONTACT_LOADERS;
beforeEach(() => {
  global.CONTACT_LOADERS = "csv-upload, shore";
});
afterAll(() => {
  if (hadLoaders) {
    global.CONTACT_LOADERS = savedLoaders;
  } else {
    delete global.CONTACT_LOADERS;
  }
});

describe("shorePersonUrl", () => {
  const org = { id: 1, features: JSON.stringify(FEATURES) };

  it("links to the person's record in Shore", () => {
    expect(shorePersonUrl(org, PERSON)).toBe(URL);
  });

  it("has no link for IDs that aren't Shore's", () => {
    ["", null, undefined, "12345", "../settings", `${PERSON}/x`].forEach(id =>
      expect(shorePersonUrl(org, id)).toBe(null)
    );
  });

  it("has no link when Shore isn't configured or its loader is off", () => {
    expect(shorePersonUrl({ id: 1, features: "{}" }, PERSON)).toBe(null);
    global.CONTACT_LOADERS = "csv-upload";
    expect(shorePersonUrl(org, PERSON)).toBe(null);
  });
});

describe("CampaignContact.shoreUrl", () => {
  let started;
  let contactId;

  beforeAll(async () => {
    await setupTest();
    started = await createStartedCampaign();
    await updateOrganizationFeatures(started.testOrganization, FEATURES);
    contactId = started.testContacts[0].id;
    await r
      .knex("campaign_contact")
      .where("id", contactId)
      .update({ external_id: PERSON });
  }, global.DATABASE_SETUP_TEARDOWN_TIMEOUT);

  afterAll(async () => {
    await cleanupTest();
  }, global.DATABASE_SETUP_TEARDOWN_TIMEOUT);

  // what the texting screen loads
  const fromTextingScreen = async user => {
    const result = await runGql(
      `mutation getContacts($assignmentId: String, $contactIds: [String]!) {
        getAssignmentContacts(assignmentId: $assignmentId, contactIds: $contactIds) {
          id
          shoreUrl
        }
      }`,
      {
        assignmentId: String(started.assignmentId),
        contactIds: [String(contactId)]
      },
      user
    );
    expect(result.errors).toBeUndefined();
    return result.data.getAssignmentContacts[0].shoreUrl;
  };

  it("is in Message Review's conversations, only for Shore contacts", async () => {
    const result = await runGql(
      `query Q($organizationId: String!) {
        conversations(
          cursor: { offset: 0, limit: 1000 }
          organizationId: $organizationId
          campaignsFilter: {}
          contactsFilter: {}
          assignmentsFilter: {}
        ) {
          conversations { contact { id shoreUrl } }
        }
      }`,
      { organizationId: String(started.organizationId) },
      started.testAdminUser
    );
    expect(result.errors).toBeUndefined();
    const linked = result.data.conversations.conversations
      .map(c => c.contact)
      .filter(c => c.shoreUrl);
    expect(linked).toEqual([{ id: String(contactId), shoreUrl: URL }]);
  });

  it("is on the texting screen for admins, and null for texters", async () => {
    expect(await fromTextingScreen(started.testAdminUser)).toBe(URL);
    expect(await fromTextingScreen(started.testTexterUser)).toBe(null);
  });

  it("appears for a texter who becomes a supervolunteer", async () => {
    await updateUserRoles(
      started.testAdminUser,
      started.organizationId,
      started.testTexterUser.id,
      ["SUPERVOLUNTEER"]
    );
    expect(await fromTextingScreen(started.testTexterUser)).toBe(URL);
  });
});
