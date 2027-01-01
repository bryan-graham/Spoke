import { getShoreConfig, shoreLoaderEnabled } from "./config";

// Shore's person IDs are UUIDs. A contact's external_id is something else when
// it came from a CSV or another loader, and then there's no record to link to.
const PERSON_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const isShorePersonId = value =>
  typeof value === "string" && PERSON_ID.test(value);

// The address of a person's record in Shore, or null when Shore isn't set up
// for the organization or the ID isn't a Shore person ID. Shore checks the
// viewer's own access, and sends a merged person's old address to the record
// that was kept.
export function shorePersonUrl(organization, externalId) {
  if (!isShorePersonId(externalId) || !shoreLoaderEnabled()) {
    return null;
  }
  const config = getShoreConfig(organization);
  return config
    ? `${config.baseUrl}/o/${config.campaign}/people/${externalId}`
    : null;
}
