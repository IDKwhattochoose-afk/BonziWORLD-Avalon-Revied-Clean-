const net = require("net");

function isLoopbackAddress(address) {
	const value = String(address || "").toLowerCase();
	if (value === "::1") return true;
	const ipv4 = value.startsWith("::ffff:") ? value.slice(7) : value;
	return net.isIP(ipv4) === 4 && Number(ipv4.split(".")[0]) === 127;
}

function isLocalHostConnection(address, forwardedFor) {
	const hasForwardedFor =
		typeof forwardedFor === "string" && forwardedFor.trim().length > 0;
	return !hasForwardedFor && isLoopbackAddress(address);
}

module.exports = { isLocalHostConnection };
