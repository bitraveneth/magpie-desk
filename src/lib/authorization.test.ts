import assert from "node:assert/strict";
import { authorizationNumberBase, normalizeLetterText, tenderAuthorizationBody, tenderAuthorizationBodyZh, tenderAuthorizationDefaults } from "../content/authorization.ts";

assert.equal(authorizationNumberBase(new Date("2026-12-28T02:00:00.000Z")), "SMA61228");
assert.match(tenderAuthorizationBodyZh(tenderAuthorizationDefaults), /深圳市喜鹊派科技有限公司/);

const body = tenderAuthorizationBody(tenderAuthorizationDefaults);

assert.match(body, /Shenzhen Magpie Technology Co\., Ltd\./);
assert.match(body, /A S & S Enterprise/);
assert.match(body, /WUKONG Multifunction Patient Simulator \(Model TYE9090\)/);
assert.match(body, /not a manufacturer authorization/);
assert.equal(body.includes("DRAFT"), false);
assert.equal(body.includes("hereby authorize"), false);
assert.equal(normalizeLetterText("China.\r\n\r\nNext"), "China.\n\nNext");

console.log("authorization template ok");
