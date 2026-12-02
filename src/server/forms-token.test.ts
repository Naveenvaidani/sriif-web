// QR ticket tokens are signed: changing the id or the secret code breaks them.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { doorCode, newCode, ticketToken } from "./forms";

process.env.SESSION_SECRET ||= "t".repeat(40); // the key is read lazily, on first use

describe("ticket tokens", () => {
  it("are stable for the same registration and differ when the code differs", () => {
    const code = newCode();
    assert.equal(ticketToken({ id: "abcdefgh-1", code }), ticketToken({ id: "abcdefgh-1", code }));
    assert.notEqual(ticketToken({ id: "abcdefgh-1", code }), ticketToken({ id: "abcdefgh-1", code: newCode() }));
    assert.match(ticketToken({ id: "abcdefgh-1", code }), /^abcdefgh-1\.[\w-]{32}$/);
  });
  it("door codes are 8 characters", () => assert.match(doorCode({ code: newCode() }), /^[A-Z0-9]{8}$/));
});
