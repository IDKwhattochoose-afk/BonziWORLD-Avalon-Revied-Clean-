const assert = require("assert");
const { isLocalHostConnection } = require("../host-role.cjs");

assert.equal(isLocalHostConnection("127.0.0.1"), true);
assert.equal(isLocalHostConnection("127.42.1.9"), true);
assert.equal(isLocalHostConnection("::1"), true);
assert.equal(isLocalHostConnection("::ffff:127.0.0.1"), true);

assert.equal(isLocalHostConnection("192.168.1.25"), false);
assert.equal(isLocalHostConnection("::ffff:192.168.1.25"), false);
assert.equal(isLocalHostConnection("127.0.0.1", "203.0.113.5"), false);
assert.equal(isLocalHostConnection("::1", "203.0.113.5"), false);

console.log("Local-host role checks passed.");
