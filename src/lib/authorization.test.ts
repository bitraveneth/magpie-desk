import assert from "node:assert/strict";
import { tenderAuthorizationBody, tenderAuthorizationDefaults } from "../content/authorization.ts";

const body = tenderAuthorizationBody(tenderAuthorizationDefaults);

assert.match(body, /Shenzhen Magpie Technology Co\., Ltd\./);
assert.match(body, /A S & S Enterprise/);
assert.match(body, /WUKONG Multifunction Patient Simulator \(Model TYE9090\)/);
assert.match(body, /does not constitute a manufacturer-issued authorization/);
assert.equal(body.includes("DRAFT"), false);

console.log("authorization template ok");
