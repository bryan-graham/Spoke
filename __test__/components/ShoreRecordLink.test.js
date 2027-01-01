/**
 * @jest-environment jsdom
 */
import React from "react";
import { mount } from "enzyme";
import { StyleSheetTestUtils } from "aphrodite";
import ShoreRecordLink from "../../src/components/ShoreRecordLink";
import ContactToolbar from "../../src/components/AssignmentTexter/ContactToolbar";
import {
  IncomingMessageList,
  prepareDataTableData
} from "../../src/components/IncomingMessageList";

const url = "https://shore.test/o/gotv/people/1";

describe("ShoreRecordLink", () => {
  beforeEach(() => StyleSheetTestUtils.suppressStyleInjection());
  afterEach(() => StyleSheetTestUtils.clearBufferAndResumeStyleInjection());

  it("opens the record in a new tab", () => {
    const a = mount(<ShoreRecordLink url={url} name="Pat" />).find("a");
    expect(a.prop("href")).toBe(url);
    expect(a.prop("target")).toBe("_blank");
    expect(a.prop("rel")).toBe("noopener noreferrer");
    expect(a.prop("aria-label")).toBe("Open Pat in Shore");
    expect(mount(<ShoreRecordLink url={url} showLabel />).text()).toContain(
      "Open in Shore"
    );
  });

  it("is absent without a url", () => {
    expect(mount(<ShoreRecordLink url={null} />).isEmptyRender()).toBe(true);
  });

  it("is in the texting screen's contact header when there's a url", () => {
    const bar = shoreUrl =>
      mount(
        <ContactToolbar
          campaign={{ id: "1", timezone: "US/Eastern" }}
          campaignContact={{ firstName: "Pat", shoreUrl }}
          navigationToolbarChildren={{ title: "1 of 1" }}
        />
      );
    expect(
      bar(url)
        .find("a")
        .prop("href")
    ).toBe(url);
    expect(bar(null).find("a").length).toBe(0);
  });

  it("is beside the name in Message Review", () => {
    const data = prepareDataTableData([
      {
        campaign: { title: "C" },
        texter: { id: null },
        contact: {
          id: "1",
          firstName: "Pat",
          lastName: "Example",
          shoreUrl: url
        }
      }
    ]);
    const list = new IncomingMessageList({ tags: [] });
    const to = list.prepareTableColumns(data).find(c => c.name === "to");
    const cell = mount(
      to.options.customBodyRender(data[0].to, { rowIndex: 0 })
    );
    expect(cell.text()).toContain("Pat Example");
    expect(cell.find("a").prop("href")).toBe(url);
  });
});
