const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const net = require("net");
//Read settings
const config = JSON.parse(fs.readFileSync("./config/server-settings.json"));
const cinemaVideosPath = path.join(__dirname, "config", "cinema-videos.json");
const cinemaVideoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const managedRoleWordsPath = path.join(__dirname, "data", "role-words.json");
const roleWordCategories = ["kingwords", "lowkingwords", "popewords"];
const isWordHash = (value) =>
        typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
const hatAssetDirectory = path.join(__dirname, "client", "img", "hats");
const hatAssetFiles = fs
        .readdirSync(hatAssetDirectory)
        .filter((file) => /\.(png|webp)$/i.test(file));
const hatIdForFile = (file) =>
        file
                .replace(/\.[^.]+$/, "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "");
const hatIdCounts = new Map();
hatAssetFiles.forEach((file) => {
        const id = hatIdForFile(file);
        hatIdCounts.set(id, (hatIdCounts.get(id) || 0) + 1);
});
const availableHats = new Set(
        hatAssetFiles.map((file) => {
                const id = hatIdForFile(file);
                return hatIdCounts.get(id) > 1
                        ? `${id}-${file.split(".").pop().toLowerCase()}`
                        : id;
        }),
);
const moderatorOnlyHats = new Set([
        "diamondcrown",
        "emeraldchain",
        "glitchcrown",
        "rainbowglitch",
        "greenpupils",
        "headphones3",
        "redcrown",
        "redpupils",
        "silverfedora",
        "bluepupils",
]);
const bonziworldKrHatIds = [
        "bowtie", "bieber", "bucket", "chain", "elon", "evil", "horse", "kamala",
        "bluebowtie", "maga", "obama", "bfdi", "pot", "tophat", "troll", "witch",
        "wizard", "chef", "ushanka", "party", "epic", "bush", "clown", "dank",
        "cigar", "illuminati", "propeller", "bfdisad", "trollsad", "aids",
        "headphones", "unicorn", "mustache", "sprout", "glitch", "cauldron",
        "frankenstein", "hockey", "pumpkin", "nopupil", "santa", "elf",
        "decorated", "rudolph", "king", "scarf2", "headphones2",
        "diamondchain", "greenhat", "purplehat", "yellowhat", "redhat", "whitehat",
        "bluehat", "goldhat", "emeraldhat",
];
bonziworldKrHatIds.forEach((id) => availableHats.add(id));

function maxHatsForLevel(level) {
        if (level >= 2) return 10;
        if (level >= 0.1) return 3;
        return 1;
}

function limitUserHats(user) {
        if (!user.public) return;
        const currentHats = Array.isArray(user.public.hats)
                ? user.public.hats
                : user.public.hat
                  ? [user.public.hat]
                  : [];
        const limited = normalizeHatSelection(currentHats, user.level);
        user.public.hats = limited;
        user.public.hat = limited[0] || null;
        user.hats = limited;
}

function normalizeHatSelection(selection, level) {
        const requested = Array.isArray(selection)
                ? selection
                : typeof selection === "string"
                  ? selection.split(/\s+/)
                  : [];
        return [
                ...new Set(
                        requested
                                .filter((id) => typeof id === "string")
                                .map((id) => id.trim().toLowerCase())
                                .filter(
                                        (id) =>
                                                id &&
                                                availableHats.has(id) &&
                                                (!moderatorOnlyHats.has(id) ||
                                                        level >= 1),
                                ),
                ),
        ].slice(0, maxHatsForLevel(level));
}

// Privileged words are supplied by the operator at runtime. The archive
// contained real-looking values, so the fork intentionally ships with no
// usable admin credentials in source control.
function hashedEnv(name) {
        const value = process.env[name];
        return value
                ? crypto.createHash("sha256").update(value).digest("hex")
                : "";
}

function hashedEnvList(name) {
        return (process.env[name] || "")
                .split(",")
                .map((value) => value.trim())
                .filter(Boolean)
                .map((value) =>
                        crypto.createHash("sha256").update(value).digest("hex"),
                );
}

config.godword = hashedEnv("BONZI_GODWORD");
config.adminword = hashedEnv("BONZI_ADMINWORD");
config.jimmode = hashedEnv("BONZI_JIMMODE");
config.maxmode = hashedEnv("BONZI_MAXMODE");
config.kingwords = hashedEnvList("BONZI_KINGWORDS");
config.lowkingwords = hashedEnvList("BONZI_LOW_KINGWORDS");
config.popewords = hashedEnvList("BONZI_POPEWORDS");

function loadManagedRoleWords() {
        try {
                const stored = JSON.parse(fs.readFileSync(managedRoleWordsPath, "utf8"));
                if (
                        !stored ||
                        typeof stored !== "object" ||
                        Array.isArray(stored) ||
                        (stored.godword !== undefined &&
                                stored.godword !== "" &&
                                !isWordHash(stored.godword)) ||
                        [...roleWordCategories].some(
                                (category) =>
                                        stored[category] !== undefined &&
                                        (!Array.isArray(stored[category]) ||
                                                stored[category].some(
                                                        (hash) => !isWordHash(hash),
                                                )),
                        )
                ) {
                        throw new Error("data/role-words.json has an invalid format.");
                }
                if (stored.godword !== undefined) config.godword = stored.godword;
                roleWordCategories.forEach((category) => {
                        if (Array.isArray(stored[category])) {
                                config[category] = [...new Set(stored[category])];
                        }
                });
        } catch (error) {
                if (error.code !== "ENOENT") throw error;
        }
}

function persistManagedRoleWords() {
        fs.mkdirSync(path.dirname(managedRoleWordsPath), { recursive: true });
        const temporaryPath = `${managedRoleWordsPath}.tmp`;
        fs.writeFileSync(
                temporaryPath,
                JSON.stringify(
                        {
                                godword: config.godword || "",
                                kingwords: config.kingwords,
                                lowkingwords: config.lowkingwords,
                                popewords: config.popewords,
                        },
                        null,
                        2,
                ) + "\n",
                { encoding: "utf8", mode: 0o600 },
        );
        fs.renameSync(temporaryPath, managedRoleWordsPath);
        fs.chmodSync(managedRoleWordsPath, 0o600);
}

loadManagedRoleWords();

function manageGodwords(user, param) {
        if (user.level < 5) return;
        const [action, category, value] = String(param || "").trim().split(/\s+/);
        if (action === "status") {
                showOperationWindow(
                        user,
                        "GODWORD MANAGER",
                        `<p>Godword: ${config.godword ? "configured" : "not configured"}</p><p>High kingwords: ${config.kingwords.length}</p><p>Low kingwords: ${config.lowkingwords.length}</p><p>Popewords: ${config.popewords.length}</p><p>Values are never displayed.</p>`,
                );
                return;
        }

        if (category === "godword") {
                if (action === "clear" && !value) {
                        config.godword = "";
                        persistManagedRoleWords();
                        addAuditEntry(user, "cleared managed godword");
                        showOperationWindow(user, "GODWORD MANAGER", "Godword cleared.");
                        return;
                }
                if (action === "set" && isWordHash(value)) {
                        config.godword = value.toLowerCase();
                        persistManagedRoleWords();
                        addAuditEntry(user, "replaced managed godword");
                        showOperationWindow(user, "GODWORD MANAGER", "Godword replaced.");
                        return;
                }
                showOperationWindow(user, "GODWORD MANAGER", "Use set or clear for the godword.");
                return;
        }

        if (!roleWordCategories.includes(category) || !isWordHash(value)) return;
        const words = config[category];
        if (action === "add") {
                if (!words.includes(value.toLowerCase())) {
                        words.push(value.toLowerCase());
                        persistManagedRoleWords();
                        addAuditEntry(user, "added managed role word", category);
                }
                showOperationWindow(user, "GODWORD MANAGER", "Word added.");
                return;
        }
        if (action === "remove") {
                config[category] = words.filter(
                        (wordHash) => wordHash !== value.toLowerCase(),
                );
                persistManagedRoleWords();
                addAuditEntry(user, "removed managed role word", category);
                showOperationWindow(user, "GODWORD MANAGER", "Word removed if it was present.");
        }
}

function activatePopeMode(user, param) {
        const wordHash = crypto.createHash("sha256").update(param).digest("hex");
        if (!config.popewords.includes(wordHash)) return;
        setRoleLevel(user, 4, true);
        recordRoyalLog(user, "became", null, "Pope");
        user.socket.emit("update_self", {
                level: 4,
                roomowner: user.room.ownerID == user.public.guid,
        });
}
const jokes = JSON.parse(fs.readFileSync("./config/jokes.json"));
const facts = JSON.parse(fs.readFileSync("./config/facts.json"));
const copypastas = JSON.parse(fs.readFileSync("./config/copypastas.json"));

function readCinemaVideos() {
        try {
                const videos = JSON.parse(fs.readFileSync(cinemaVideosPath, "utf8"));
                if (
                        !Array.isArray(videos) ||
                        videos.some((videoId) => !cinemaVideoIdPattern.test(videoId))
                ) {
                        throw new Error("config/cinema-videos.json must be an array of YouTube video IDs.");
                }
                return [...new Set(videos)];
        } catch (error) {
                if (error.code === "ENOENT") return [];
                throw error;
        }
}

let cinemaVideos = readCinemaVideos();

function saveCinemaVideos() {
        fs.writeFileSync(
                cinemaVideosPath,
                JSON.stringify(cinemaVideos, null, 2) + "\n",
                "utf8",
        );
}

function extractCinemaVideoId(value) {
        const input = String(value || "").trim();
        if (cinemaVideoIdPattern.test(input)) return input;
        try {
                const url = new URL(input);
                const hostname = url.hostname.toLowerCase();
                if (hostname === "youtu.be") {
                        const id = url.pathname.split("/").filter(Boolean)[0];
                        return cinemaVideoIdPattern.test(id || "") ? id : "";
                }
                if (
                        hostname === "youtube.com" ||
                        hostname === "www.youtube.com" ||
                        hostname === "m.youtube.com"
                ) {
                        const id =
                                url.searchParams.get("v") ||
                                url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ||
                                "";
                        return cinemaVideoIdPattern.test(id) ? id : "";
                }
        } catch {}
        return "";
}

function cinemaCommand(user, param) {
        if (user.level < 4) return;
        const [action = "help", ...argumentsList] = String(param || "")
                .trim()
                .split(/\s+/);
        const room = (module.exports.rooms || {}).cinema;
        if (!room) return;

        if (action === "restart") {
                if (!cinemaVideos.length) {
                        showOperationWindow(
                                user,
                                "CINEMA",
                                "No approved videos yet. A Godmode user can add one with <strong>/cinema add [YouTube URL or ID]</strong>.",
                        );
                        return;
                }
                room.emit("cinema_restart");
                return;
        }

        if (action === "tracker") {
                if (user.room.name !== "cinema") {
                        showOperationWindow(
                                user,
                                "CINEMA TRACKER",
                                "Join the cinema room to see your local video and playback history.",
                        );
                        return;
                }
                user.socket.emit("cinema_tracker_request");
                return;
        }

        if (user.level < 5) return;
        if (action === "add") {
                const videoId = extractCinemaVideoId(argumentsList.join(" "));
                if (!videoId) {
                        showOperationWindow(
                                user,
                                "CINEMA",
                                "Use <strong>/cinema add [YouTube URL or 11-character video ID]</strong>.",
                        );
                        return;
                }
                if (cinemaVideos.includes(videoId)) {
                        showOperationWindow(user, "CINEMA", "That video is already approved.");
                        return;
                }
                cinemaVideos.push(videoId);
                saveCinemaVideos();
                room.emit("cinema_videos", [...cinemaVideos]);
                addAuditEntry(user, "added approved cinema video", videoId);
                showOperationWindow(user, "CINEMA", `Approved video ${videoId}.`);
                return;
        }

        if (action === "remove") {
                const videoId = extractCinemaVideoId(argumentsList.join(" "));
                const videoIndex = cinemaVideos.indexOf(videoId);
                if (!videoId || videoIndex === -1) {
                        showOperationWindow(user, "CINEMA", "That video is not in the approved list.");
                        return;
                }
                cinemaVideos.splice(videoIndex, 1);
                saveCinemaVideos();
                addAuditEntry(user, "removed approved cinema video", videoId);
                room.emit("cinema_videos", [...cinemaVideos]);
                showOperationWindow(user, "CINEMA", `Removed video ${videoId}.`);
                return;
        }

        if (action === "list") {
                const list = cinemaVideos.length
                        ? `<ol>${cinemaVideos.map((videoId) => `<li><a href="https://www.youtube.com/watch?v=${videoId}" target="_blank" rel="noopener noreferrer">${videoId}</a></li>`).join("")}</ol>`
                        : "<p>No videos are approved yet.</p>";
                showOperationWindow(
                        user,
                        "APPROVED CINEMA VIDEOS",
                        `${list}<p>Use <strong>/cinema add [YouTube URL or ID]</strong> or <strong>/cinema remove [YouTube URL or ID]</strong>.</p>`,
                );
                return;
        }

        showOperationWindow(
                user,
                "CINEMA COMMANDS",
                "<p><strong>Pope and higher:</strong> /cinema restart, /cinema tracker</p><p><strong>Godmode:</strong> /cinema add [YouTube URL or ID], /cinema remove [YouTube URL or ID], /cinema list</p>",
        );
}

function manageCinemaVideos(user, param) {
        if (user.level < 5) return;
        const [action = "open", ...argumentsList] = String(param || "")
                .trim()
                .split(/\s+/)
                .filter(Boolean);
        const cinemaRoom = (module.exports.rooms || {}).cinema;
        let message = "";

        if (action === "add") {
                const videoId = extractCinemaVideoId(argumentsList.join(" "));
                if (!videoId) {
                        message = "Enter a YouTube URL or 11-character video ID.";
                } else if (cinemaVideos.includes(videoId)) {
                        message = "That video is already in the list.";
                } else {
                        cinemaVideos.push(videoId);
                        saveCinemaVideos();
                        if (cinemaRoom)
                                cinemaRoom.emit("cinema_videos", [...cinemaVideos]);
                        addAuditEntry(user, "added approved cinema video", videoId);
                        message = "Video added.";
                }
        } else if (action === "remove") {
                const videoId = extractCinemaVideoId(argumentsList.join(" "));
                const videoIndex = cinemaVideos.indexOf(videoId);
                if (!videoId || videoIndex === -1) {
                        message = "That video is not in the list.";
                } else {
                        cinemaVideos.splice(videoIndex, 1);
                        saveCinemaVideos();
                        if (cinemaRoom)
                                cinemaRoom.emit("cinema_videos", [...cinemaVideos]);
                        addAuditEntry(user, "removed approved cinema video", videoId);
                        message = "Video removed.";
                }
        } else if (action !== "open") {
                message = "Use /managecinemavideos to open the panel.";
        }

        user.socket.emit("cinema_manager", {
                videoIds: [...cinemaVideos],
                message,
        });
}

function activateGodmode(user, param) {
        param = crypto.createHash("sha256").update(param).digest("hex");
        if (param == config.godword) {
                setRoleLevel(user, 5, true);
                recordRoyalLog(user, "became", null, "Godmode");
                user.socket.emit("update_self", {
                        level: 5,
                        roomowner: user.room.ownerID == user.public.guid,
                });
        }
}

function setRoleLevel(user, level, persist = false) {
        user.level = level;
        limitUserHats(user);
        user.public.role =
                level >= 6
                        ? "local-host"
                        : level >= 5
                        ? "godmode"
                        : level >= 4
                          ? "pope"
                          : level === 3
                            ? "high-king"
                            : level === 2
                              ? "low-king"
                              : "";
        if (persist && user.setPermanentRole) user.setPermanentRole(level);
        if (user.room) user.room.emit("update", user.public);
}

function roleLabel(level) {
return level >= 6
? "Local Host"
: level >= 5
? "Godmode"
: level >= 4
		? "Pope"
		: level === 3
			? "High King"
			: level === 2
				? "Low King"
				: "User";
}

function recordRoyalLog(actor, action, target, targetRole, targetName) {
	if (!actor.room || !Array.isArray(actor.room.royalLog)) return;
	const entry = {
		timestamp: Date.now(),
		actor: actor.public.name,
		actorRole: roleLabel(actor.level),
		action,
		target: targetName || (target ? target.public.name : ""),
		targetRole: targetRole || "",
	};
	actor.room.royalLog.push(entry);
	if (actor.room.royalLog.length > 50) actor.room.royalLog.shift();
	actor.room.emit("royal_log", entry);
}

const serverStartedAt = Date.now();
const auditTrail = [];
const snapshotDirectory = path.join(process.cwd(), "data", "snapshots");

function escapeHtml(value) {
        return String(value == null ? "" : value)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;");
}

function refreshPollResults(room) {
        const activePoll = room && room.polldata;
        if (!activePoll || activePoll.closed) return;
        activePoll.options.forEach((option) => {
                option.votes = 0;
        });
        let totalVotes = 0;
        Object.values(room.users || {}).forEach((participant) => {
                if (
                        Number.isInteger(participant.pollVote) &&
                        activePoll.options[participant.pollVote]
                ) {
                        activePoll.options[participant.pollVote].votes++;
                        totalVotes++;
                }
        });
        activePoll.totalVotes = totalVotes;
        room.emit("vote", activePoll);
}

function closeRoomPoll(room) {
        const activePoll = room && room.polldata;
        if (!activePoll || activePoll.closed) return false;
        activePoll.closed = true;
        if (room.pollTimer) clearTimeout(room.pollTimer);
        room.pollTimer = null;
        room.emit("poll_closed", activePoll);
        return true;
}

function addAuditEntry(actor, action, details = "") {
        const entry = {
                timestamp: new Date().toISOString(),
                actor: actor && actor.public ? actor.public.name : "SYSTEM",
                actorRole: actor ? roleLabel(actor.level) : "SYSTEM",
                action,
                details: String(details || ""),
        };
        auditTrail.push(entry);
        if (auditTrail.length > 100) auditTrail.shift();
        return entry;
}

function onlineUserCount() {
        return Object.values(module.exports.rooms || {}).reduce(
                (count, currentRoom) =>
                        count + Object.keys(currentRoom.users).length,
                0,
        );
}

function serverStatus() {
        const roomList = Object.values(module.exports.rooms || {});
        return {
                uptimeSeconds: Math.floor((Date.now() - serverStartedAt) / 1000),
                pid: process.pid,
                rooms: roomList.length,
                users: onlineUserCount(),
                messages: roomList.reduce(
                        (total, currentRoom) => total + currentRoom.msgsSent,
                        0,
                ),
                commands: roomList.reduce(
                        (total, currentRoom) => total + currentRoom.cmdsSent,
                        0,
                ),
                sanitizing: module.exports.sanitizeEnabled !== false,
                snapshots: fs.existsSync(snapshotDirectory)
                        ? fs
                                  .readdirSync(snapshotDirectory)
                                  .filter((file) => file.endsWith(".json"))
                                  .length
                        : 0,
        };
}

function showOperationWindow(user, title, html) {
        user.socket.emit("window", {
                title,
                html: `<div class="overpowered-window">${html}</div>`,
        });
}

function databaseSnapshot(user) {
        fs.mkdirSync(snapshotDirectory, { recursive: true });
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const filename = `bonziworld-${timestamp}.json`;
        const snapshot = {
                createdAt: new Date().toISOString(),
                createdBy: user.public.name,
                status: serverStatus(),
                rooms: Object.values(module.exports.rooms || {}).map(
                        (currentRoom) => ({
                                name: currentRoom.name,
                                private: currentRoom.private,
                                ownerID: currentRoom.ownerID,
                                reg: currentRoom.reg,
                                msgsSent: currentRoom.msgsSent,
                                cmdsSent: currentRoom.cmdsSent,
                                loginCount: currentRoom.loginCount,
                                byoutube: currentRoom.byoutube,
                                royalLog: currentRoom.royalLog,
                                users: Object.values(currentRoom.users).map(
                                        (currentUser) => ({
                                                ...currentUser.public,
                                                level: currentUser.level,
                                                sanitizing:
                                                        currentUser.sanitize !==
                                                        false,
                                        }),
                                ),
                        }),
                ),
                auditTrail: auditTrail.slice(-100),
        };
        fs.writeFileSync(
                path.join(snapshotDirectory, filename),
                JSON.stringify(snapshot, null, 2) + "\n",
                "utf8",
        );
        addAuditEntry(user, "created database snapshot", filename);
        showOperationWindow(
                user,
                "DATABASE SNAPSHOT",
                `<p>Snapshot created successfully.</p><p><strong>${escapeHtml(filename)}</strong></p><p>Stored in the server's data/snapshots directory.</p>`,
        );
}

function resetDatabase(user) {
        const rooms = module.exports.rooms || {};
        Object.values(rooms).forEach((currentRoom) => {
                currentRoom.reg = 0;
                currentRoom.msgsSent = 0;
                currentRoom.cmdsSent = 0;
                currentRoom.loginCount = 0;
                currentRoom.royalLog = [];
                currentRoom.byoutube = { videoId: "", locked: false };
                currentRoom.emit("royal_log_reset");
        });
        Object.keys(rooms).forEach((roomName) => {
                if (
                        rooms[roomName].private &&
                        Object.keys(rooms[roomName].users).length === 0
                ) {
                        delete rooms[roomName];
                }
        });
        auditTrail.length = 0;
        addAuditEntry(
                user,
                "reset database",
                "cleared transient room state and audit history",
        );
        showOperationWindow(
                user,
                "DATABASE RESET",
                "<p>The in-memory room database was reset.</p><p>Room counters, room activity logs, video state, and the audit history were cleared. Connected users were kept online.</p>",
        );
}

function restartServer(user) {
        addAuditEntry(user, "requested server restart");
        Object.values(module.exports.rooms || {}).forEach((currentRoom) => {
                Object.values(currentRoom.users).forEach((currentUser) => {
                        currentUser.socket.emit("restart");
                });
        });
        setImmediate(() => process.exit(0));
}

function forceMessage(actor, param) {
	if (!param.includes(" ")) return;
	const target = param.substring(0, param.indexOf(" "));
	const message = param.substring(param.indexOf(" ") + 1).trim();
	const targetUser = find(target);
	if (
		!targetUser ||
		targetUser.room !== actor.room ||
		message.length === 0 ||
		message.length > config.maxmessage
	)
		return;

	const text = markup(message);
	actor.room.emit("talk", {
		guid: targetUser.public.guid,
		text: text.mtext,
		say: text.rtext,
	});
	actor.room.msgsSent++;
	recordRoyalLog(actor, "used force-message on", targetUser);
}

const targetFirstCommands = new Set([
	"kick",
	"shadowkick",
	"shadow-kick",
	"deadify",
	"canvasban",
	"tagsom",
	"force-message",
	"forcemessage",
]);

function forceCommand(actor, param) {
	if (actor.level < 5) return;
	const parts = String(param || "")
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	const targetId = parts.shift();
	const commandName = (parts.shift() || "").toLowerCase().replace(/^\/+/, "");
	const commandArgs = parts.join(" ");
	const commandRegistry = module.exports.commands;

	if (!targetId || !commandName || commandName === "forcecommand") {
		showOperationWindow(
			actor,
			"FORCE COMMAND",
			"<p>Use /forcecommand [target] [command] [arguments]. Use {TARGET} in the arguments to insert the selected user's ID.</p>",
		);
		return;
	}

	const target = find(targetId);
	if (!target || target.room !== actor.room) {
		showOperationWindow(actor, "FORCE COMMAND", "<p>Choose a user in your room.</p>");
		return;
	}
	if (
		!Object.prototype.hasOwnProperty.call(commandRegistry, commandName) ||
		typeof commandRegistry[commandName] !== "function"
	) {
		showOperationWindow(
			actor,
			"FORCE COMMAND",
			"<p>That server command does not exist.</p>",
		);
		return;
	}

	const handlerParam = commandArgs.includes("{TARGET}")
		? commandArgs.replaceAll("{TARGET}", targetId)
		: targetFirstCommands.has(commandName)
			? [targetId, commandArgs].filter(Boolean).join(" ")
			: commandArgs;
	commandRegistry[commandName](actor, handlerParam);
	addAuditEntry(actor, "used forcecommand", `${commandName} on ${target.public.guid}`);
}

function byoutube(user, param) {
	if (user.room.name === "cinema") return;
	const requestedValue = param.trim().split(/\s+/)[0];
	const action = requestedValue.toLowerCase();
	const roomState = user.room.byoutube;
	if (!roomState) return;

	if (action === "lock") {
		roomState.locked = true;
		user.room.emit("byoutube", roomState);
		user.room.emit("window", {
			title: "BonziTV",
			html: "byoutube has been locked",
		});
		return;
	}

	if (action === "unlock") {
		if (user.level < 3) return;
		roomState.locked = false;
		user.room.emit("byoutube", roomState);
		user.room.emit("window", {
			title: "BonziTV",
			html: "byoutube has been unlocked",
		});
		return;
	}

	if (roomState.locked && user.level < 3) return;

	if (action === "stop") {
		roomState.videoId = "";
		user.room.emit("byoutube", roomState);
		return;
	}

	if (!/^[A-Za-z0-9_-]{11}$/.test(requestedValue)) return;
	roomState.videoId = requestedValue;
	user.room.emit("byoutube", roomState);
}

module.exports.ccblacklist = [];

function ipToInt(ip) {
        let ipInt = BigInt(0);
        if (ip.startsWith(":")) ip = 0 + ip;
        else if (ip.endsWith(":")) ip = ip + 0;
        ip = ip.split(":");
        let index = ip.indexOf("");
        ip.splice(ip.indexOf(""), 1);
        while (ip.length < 8) ip.splice(index, 0, 0);
        ip.map((e) => {
                return parseInt("0x" + e);
        }).forEach((octet) => {
                ipInt = (ipInt << BigInt(16)) + BigInt(octet);
        });
        return ipInt;
}

function banAddressKey(ip) {
        const address = String(ip || "").split(",")[0].trim();
        if (address.includes(":")) return ipToInt(address) >> BigInt(64);
        return address;
}

function sameBanAddress(left, right) {
        return banAddressKey(left) === banAddressKey(right);
}

function persistTempBans() {
        fs.writeFileSync(
                "./config/tempbans.json",
                JSON.stringify(module.exports.tempbans, null, 2) + "\n",
        );
}

function removeExpiredTempBans() {
        const now = Date.now();
        const active = module.exports.tempbans.filter(
                (ban) => Number(ban.expiresAt) > now,
        );
        if (active.length !== module.exports.tempbans.length) {
                module.exports.tempbans = active;
                persistTempBans();
        }
}

function showBanError(user, message) {
        user.socket.emit("window", {
                title: "BAN FAILED",
                html: message,
        });
}

function disconnectBannedUsers(address, bannedBy, reason, expiresAt) {
        Object.keys(module.exports.rooms || {}).forEach((roomName) => {
                const room = module.exports.rooms[roomName];
                Object.keys(room.users).forEach((guid) => {
                        const bannedUser = room.users[guid];
                        if (!sameBanAddress(bannedUser.socket.ip, address)) return;
                        bannedUser.socket.emit("ban", {
                                ip: bannedUser.socket.ip,
                                bannedby: bannedBy,
                                reason,
                                expiresAt: expiresAt || 0,
                        });
                        bannedUser.socket.disconnect();
                });
        });
}

function addPermanentBan(user, param) {
        if (!param.includes(" ")) {
                showBanError(user, "MUST SPECIFY AN IP AND BAN REASON");
                return;
        }
        const address = param.substring(0, param.indexOf(" ")).trim();
        const reason = param.substring(param.indexOf(" ") + 1).trim();
        if (!address || !reason) {
                showBanError(user, "MUST SPECIFY AN IP AND BAN REASON");
                return;
        }

        module.exports.bans.push(banAddressKey(address));
        module.exports.reasons.push(reason);
        module.exports.bancount++;
        fs.appendFileSync(
                "./config/bans.txt",
                address.replace(/[\r\n]/g, "") +
                        "/" +
                        reason.replace(/[\r\n]/g, " ") +
                        "\n",
        );
        disconnectBannedUsers(address, user.public.name, reason);
        recordRoyalLog(user, "permanently banned an address");
}

const temporaryBanDurations = {
        "5m": 5 * 60 * 1000,
        "15m": 15 * 60 * 1000,
        "1h": 60 * 60 * 1000,
        "3h": 3 * 60 * 60 * 1000,
};

function addTemporaryBan(user, param) {
        const parts = param.trim().split(/\s+/);
        const address = parts.shift();
        const duration = (parts.shift() || "").toLowerCase();
        const reason = parts.join(" ").trim();
        const durationMs = temporaryBanDurations[duration];
        if (!address || !durationMs || !reason) {
                showBanError(
                        user,
                        "USE: /tempban [IP] [5m|15m|1h|3h] [reason]",
                );
                return;
        }

        removeExpiredTempBans();
        const expiresAt = Date.now() + durationMs;
        module.exports.tempbans = module.exports.tempbans.filter(
                (ban) => !sameBanAddress(ban.address, address),
        );
        module.exports.tempbans.push({
                address,
                expiresAt,
                reason,
        });
        persistTempBans();
        module.exports.bancount++;
        disconnectBannedUsers(address, user.public.name, reason, expiresAt);
        recordRoyalLog(user, "temporarily banned an address");
}

function persistCanvasBans() {
        fs.writeFileSync(
                "./config/canvasbans.json",
                JSON.stringify(module.exports.canvasbans, null, 2) + "\n",
        );
}

function addCanvasBan(user, param) {
        const target = find(String(param || "").trim());
        if (
                !target ||
                target.room !== user.room ||
                target.level >= user.level ||
                !target.socket.ip
        )
                return;

        const address = target.socket.ip;
        module.exports.canvasbans = module.exports.canvasbans.filter(
                (ban) => !sameBanAddress(ban.address, address),
        );
        module.exports.canvasbans.push({
                address,
                bannedBy: user.public.name,
                reason: "401 Unauthorized",
                createdAt: Date.now(),
        });
        persistCanvasBans();
        module.exports.bancount++;
        target.socket.emit("canvasban", {
                bannedby: user.public.name,
                ip: address,
                reason: "401 Unauthorized",
        });
        target.socket.disconnect();
        recordRoyalLog(user, "canvas-banned", target);
}

//what keeps scrabby hatered in here
//also im clueless because i keep crashing in here due to..
//bad computer performance
//this is bullshit

//otherwise i have to change the client to lightweight for a rewrite
//and i dont want to do that
//so im just gonna keep this here
//and hope it works

//NOTE: List parsing must be compatible with text editors that add \r and ones that don't
let ccc = fs.readFileSync("./config/colors.txt").toString().replace(/\r/g, "");
if (ccc.endsWith("\n")) ccc = ccc.substring(0, ccc.length - 1);
const colors = ccc.split("\n");
let klog = [];
let markuprules = {
        "**": "b", //these 4 markdowns are sane and normal
        __: "u",
        "--": "s",
        "~~": "i",
        "*comic*": "span class='comicsans'", 
        "*08*": "font style='background-image: linear-gradient(90deg, yellow, black); color: silver; border-radius: 5px; box-shadow: 0px 0px 5px black; text-shadow: 0px 0px 5px black;'",
        "###": "font style='animation: rainbow 3s infinite;'",
        "*ry*": "font style='animation: redyellow 3s infinite;'",
        "#1#": "span class='bgay-rainbow'",
        "#2#": "span class='rainb'",
        "^^": "font size=5",
        "*f1*": "span class='fliph'",
        "*f2*": "span class='flipv'",
        "*rage*": "span class='raging'",
        "*shake*": "span class='quake'",
        "*spin*": "span class='spin'",
        "*invis*": "span class='invis'",
        "``": "span class='code'",
        "*bigger*": "font size=6",
        "*biggest*": "font size=7",
        "*rnbwf*": "font style='animation: rainbow 1s infinite linear;'",
        "%%": "marquee scrollamount=6",
        "$s$": "gay-schizo",
        "$g$": "gay-greenoutline",
        "^b^": "gay-blueglow",
};
let markleftrules = {
        color: "color",
        font: "font-family",
        weight: "font-weight",
};

const emotes = {
        cool: [{ type: 1, anim: "swag_fwd" }],
        praise: [{ type: 1, anim: "praise_fwd" }],
        earth: [{ type: 1, anim: "earth_fwd" }],
        shrug: [{ type: 1, anim: "shrug_fwd" }],
        laugh: [{ type: 1, anim: "laugh_fwd" }],
        clap: [
                { type: 1, anim: "clap_fwd" },
                { type: 1, anim: "clap_back" },
        ],
        beat: [{ type: 1, anim: "beat_fwd" }],
        bow: [{ type: 1, anim: "bow_fwd" }],
        think: [{ type: 1, anim: "think_fwd" }],
        smile: [{ type: 1, anim: "grin_fwd" }],
};

module.exports.config = config;
module.exports.colors = colors;
module.exports.bancount = 0;
module.exports.rooms;
module.exports.bans = [];
module.exports.reasons = [];
module.exports.tempbans = [];
module.exports.sanitizeEnabled = true;
try {
        module.exports.canvasbans = JSON.parse(
                fs.readFileSync("./config/canvasbans.json"),
        ).filter(
                (ban) =>
                        ban &&
                        typeof ban.address == "string" &&
                        typeof ban.reason == "string",
        );
} catch {
        module.exports.canvasbans = [];
}
module.exports.vpnLocked = false;
const whitelist = [
        "https://files.catbox.moe",
        "https://cdn.discordapp.com",
        "https://media.discordapp.net",
        "https://discord.com",
        "https://pomf2.lain.la",
        "https://i.ibb.co",
        "https://i.imgur.com",
        "https://file.garden",
        "https://encrypted-tbn0.gstatic.com",
        "https://upload.wikimedia.org",
];
module.exports.whitelist = whitelist;
function allowedMediaUrl(value, requireWhitelist = false) {
        try {
                const url = new URL(value.trim());
                const hostname = url.hostname.toLowerCase();
                const isIpLiteral =
                        hostname.startsWith("[") ||
                        /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
                if (
                        url.protocol !== "https:" ||
                        url.username ||
                        url.password ||
                        url.port ||
                        !hostname.includes(".") ||
                        isIpLiteral ||
                        [".localhost", ".local", ".internal", ".lan"].some(
                                (suffix) =>
                                        hostname === suffix.slice(1) ||
                                        hostname.endsWith(suffix),
                        )
                )
                        return "";
                if (requireWhitelist) {
                        const allowed = whitelist.some((origin) => {
                                const host = new URL(origin).hostname;
                                return hostname === host || hostname.endsWith("." + host);
                        });
                        if (!allowed) return "";
                }
                return url.href;
        } catch {
                return "";
        }
}
function escapeMediaAttribute(value) {
        return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function sendPendingImages(room) {
        const entries = room.pendingImages.map(({ id, url, dispname, submittedAt }) => ({
                id, url, dispname, submittedAt,
        }));
        Object.values(room.users).forEach((reviewer) => {
                if (reviewer.isJanitor || reviewer.level >= 4) {
                        reviewer.socket.emit("pending_images", entries);
                }
        });
}
setInterval(() => {
        module.exports.bancount = 0;
}, 60000 * 5);
module.exports.commands = {
        appointjanitor: (user, param) => {
                const target = find(param.trim());
                if (user.level < 4 || !target || target === user || target.level >= user.level) return;
                if (!target.setPermanentJanitor(true)) return;
                recordRoyalLog(user, "appointed Janitor", target, "Janitor");
        },
        removejanitor: (user, param) => {
                const target = find(param.trim());
                if (user.level < 4 || !target || target === user || target.level >= user.level || !target.isJanitor) return;
                if (!target.setPermanentJanitor(false)) return;
                recordRoyalLog(user, "removed Janitor", target, "");
        },
        reviewimages: (user) => {
                if (!user.isJanitor && user.level < 4) return;
                user.socket.emit("pending_images", user.room.pendingImages || []);
        },
        approveimage: (user, param) => {
                if (!user.isJanitor && user.level < 4) return;
                const index = user.room.pendingImages.findIndex((entry) => entry.id === param.trim());
                if (index < 0) return;
                const [entry] = user.room.pendingImages.splice(index, 1);
                user.room.emit("talk", {
                        guid: user.room.users[entry.guid]
                                ? entry.guid
                                : user.public.guid,
                        text: `<img src="${escapeMediaAttribute(entry.url)}" class="usermedia" alt="Shared image">`,
                        say: "",
                });
                sendPendingImages(user.room);
        },
        rejectimage: (user, param) => {
                if (!user.isJanitor && user.level < 4) return;
                const index = user.room.pendingImages.findIndex((entry) => entry.id === param.trim());
                if (index < 0) return;
                user.room.pendingImages.splice(index, 1);
                sendPendingImages(user.room);
        },
        hat: (user, param) => {
                if (user.public.locked) return;

                param = param.toLowerCase().trim();

                if (param === "none" || param === "remove" || param === "off") {
                        user.hats = [];
                        user.public.hats = [];
                        user.room.emit("update", user.public);
                        return;
                }

                const validHats = [
                        "bfdi",
                        "bieber",
                        "bowtie",
                        "bucket",
                        "bull",
                        "3dglasses",
                        "ant",
                        "astronaut",
                        "back",
                        "ballet",
                        "bear",
                        "cap",
                        "chain",
                        "chef",
                        "cigar",
                        "clippy",
                        "cobby",
                        "cowboy",
                        "bwi",
                        "cake",
                        "cape",
                        "cauldron",
                        "dank",
                        "elon",
                        "evil",
                        "glitch",
                        "horse",
                        "illuminati",
                        "illuminati2",
                        "kfc",
                        "maga",
                        "ninja",
                        "pan",
                        "pot",
                        "propeller",
                        "satan",
                        "tophat",
                        "trash",
                        "troll",
                        "witch",
                        "wizard",
                        "aids",
                        "jartycuck",
                        "kamala",
                        "obama",
                        "bluebowtie",
                        "ushanka",
                        "party",
                        "epic",
                        "bush",
                        "clown",
                        "trollsad",
                        "bfdisad",
                        "headphones",
                        "unicorn",
                        "sprout",
                        "mustache",
                        "frankenstein",
                        "hockey",
                        "pumpkin",
                        "nopupil",
                        "decorated",
                        "rudolph",
                        "king",
                        "scarf2",
                        "diamondchain",
                        "greenhat",
                        "purplehat",
                        "redhat",
                        "whitehat",
                        "bluehat",
                        "goldhat",
                        "emeraldhat",
                        "yahu",
                        "windows",
                        "headphones2",
                        "whiteobama",
                        "elf",
                        "yellowcowboyhat",
                        "yellowhair",
                        "yellowhat",

                        //im feeling jolly
                        "santa",
                        "xmasbowtie",
                ];

                let hatList = param
                        .split(" ")
                        .filter((hat) => hat.trim() !== "");

                let newHats = [];
                for (let i = 0; i < hatList.length && newHats.length < 3; i++) {
                        let hat = hatList[i];

                        //thats on me
                        if (
                                hat === "jim" &&
                                (user.level >= 3 ||
                                        user.room.ownerID === user.public.guid)
                        ) {
                                newHats.push("jim");
                        }
                        //fixed so that it wont fuck up the server.. (probably..............)
                        /*because
                        Uncaught SyntaxError C:\Users\Gaming Pc\Downloads\BonziWORLDCC\commands.js:115
                user.hats = newHats;
                ^^^^

        SyntaxError: Unexpected identifier 'user'
        at wrapSafe (<node_internals>/internal/modules/cjs/loader:1662:*/
                        else if (
                                hat === "king" &&
                                (user.level >= 1 ||
                                        user.room.ownerID === user.public.guid)
                        ) {
                                newHats.push("king");
                        } else if (
                                validHats.includes(hat) &&
                                !newHats.includes(hat)
                        ) {
                                newHats.push(hat);
                        }
                }

                user.hats = newHats;
                user.public.hats = user.hats;
                user.room.emit("update", user.public);
        },//max???????????
        color: (user, param) => {
                param = param
                        .replace(/ /g, "")
                        .replace(/"/g, "")
                        .replace(/'/g, "");
                while (param.includes("https://proxy.bonziworld.org/?"))
                        param = param.replace(
                                "https://proxy.bonziworld.org/?",
                                "",
                        );
                if (user.public.locked || param.includes(".avifs")) return;
                if (
                        param.startsWith("https://") &&
                        !param.endsWith(".svg") &&
                        !param.includes(".svg?")
                ) {
                        if (
                                module.exports.ccblacklist.includes(
                                        user.public.color,
                                ) ||
                                module.exports.ccblacklist.includes(param)
                        )
                                user.public.color = "jew";

                        if (
                                whitelist.some((ccurl) =>
                                        param.startsWith(ccurl + "/"),
                                )
                        ) {
                                user.public.color = param;
                        } else {
                                user.public.color =
                                        colors[
                                                Math.floor(
                                                        Math.random() *
                                                                colors.length,
                                                )
                                        ];
                        }
                } else {
                        param = param.toLowerCase();
                        if (colors.includes(param)) user.public.color = param;
                        else
                                user.public.color =
                                        colors[
                                                Math.floor(
                                                        Math.random() *
                                                                colors.length,
                                                )
                                        ];
                }
                user.room.emit("update", user.public);
        },
        name: (user, param) => {
                if (user.public.locked || param.length >= config.maxname)
                        return;
                param = markUpName(param);
                if (param.rtext.replace(/ /g, "").length > 0) {
                        user.public.name = param.rtext;
                        user.public.dispname = param.mtext;
                        user.room.emit("update", user.public);
                }
        },
        asshole: (user, param) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: [
                                { type: 0, text: "Hey, " + param + "!" },
                                { type: 0, text: "You're a fucking asshole!" },
                                { type: 1, anim: "grin_fwd" },
                                { type: 1, anim: "grin_back" },
                        ],
                });
        },
        bass: (user, param) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: [
                                { type: 0, text: "Hey, " + param + "!" },
                                { type: 0, text: "You're a fucking bass!" },
                                { type: 1, anim: "grin_fwd" },
                                { type: 1, anim: "grin_back" },
                        ],
                });
        },
        joke: (user, param) => {
                let joke = [];
                jokes.start[
                        Math.floor(Math.random() * jokes.start.length)
                ].forEach((jk) => {
                        if (jk.type == 0)
                                joke.push({
                                        type: 0,
                                        text: tags(jk.text, user),
                                        say:
                                        jk.say != undefined
                                                ? tags(
                                                          jk.say,
                                                          user,
                                                  )
                                                : undefined,
                                });
                        else joke.push(jk);
                });
                joke.push({ type: 1, anim: "shrug_fwd" });
                jokes.middle[
                        Math.floor(Math.random() * jokes.middle.length)
                ].forEach((jk) => {
                        if (jk.type == 0)
                                joke.push({
                                        type: 0,
                                        text: tags(jk.text, user),
                                        say:
                                        jk.say != undefined
                                                ? tags(
                                                          jk.say,
                                                          user,
                                                  )
                                                : undefined,
                                });
                        else joke.push(jk);
                });
                jokes.end[Math.floor(Math.random() * jokes.end.length)].forEach(
                        (jk) => {
                                if (jk.type == 0)
                                        joke.push({
                                                type: 0,
                                                text: tags(jk.text, user),
                                        });
                                else joke.push(jk);
                        },
                );

                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: joke,
                });
        },
        fact: (user, param) => {
                let fact = [
                        {
                                type: 0,
                                text: "Hey kids, it's time for a Fun Fact®!",
                                say: "Hey kids, it's time for a Fun Fact!",
                        },
                ];
                facts[Math.floor(Math.random() * facts.length)].forEach(
                        (item) => {
                                if (item.type == 0)
                                        fact.push({
                                                type: 0,
                                                text: tags(item.text, user),
                                                say:
                                                        item.say != undefined
                                                                ? tags(
                                                                          item.say,
                                                                          user,
                                                                  )
                                                                : undefined,
                                        });
                                else fact.push(item);
                        },
                );
                fact.push({
                        type: 0,
                        text: "o gee whilickers wasn't that sure interesting huh",
                });
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: fact,
                });
        },
        pitch: (user, param) => {
                param = parseInt(param);
                if (isNaN(param) || param > 125 || param < 15) return;
                user.public.voice.pitch = param;
                user.room.emit("update", user.public);
        },
        speed: (user, param) => {
                param = parseInt(param);
                if (isNaN(param) || param > 275 || param < 100) return;
                user.public.voice.speed = param;
                user.room.emit("update", user.public);
        },
        explode: (user, param) => {
                if (param === "me" || param === user.public.guid) {
                        user.room.emit("explode", {
                                guid: user.public.guid,
                                name: user.public.name,
                                self: true,
                        });

                        user.socket.emit("explode", {
                                guid: "self",
                                name: user.public.name,
                                self: true,
                        });

                        setTimeout(() => {
                                if (user.socket && user.socket.connected) {
                                        user.socket.disconnect();
                                }
                        }, 3000);

                        recordRoyalLog(user, "used nuke (BDOTGAY) on", user);
                        return;
                }

                let target = find(param);
                if (!target) {
                        let rooms = module.exports.rooms;
                        Object.keys(rooms).forEach((room) => {
                                Object.keys(rooms[room].users).forEach((u) => {
                                        if (
                                                rooms[room].users[u].public.name
                                                        .toLowerCase()
                                                        .includes(
                                                                param.toLowerCase(),
                                                        )
                                        ) {
                                                target = rooms[room].users[u];
                                        }
                                });
                        });
                        if (!target) {
                                return;
                        }
                }

                if (target.level >= user.level) {
                        return;
                }

                user.room.emit("explode", {
                        guid: target.public.guid,
                        name: target.public.name,
                        self: false,
                });
                recordRoyalLog(user, "used nuke (BDOTGAY) on", target);

                setTimeout(() => {
                        if (target.socket && target.socket.connected) {
                                target.socket.disconnect();
                        }
                }, 3000);
        },
        wordgap: (user, param) => {
                param = parseInt(param);
                if (isNaN(param) || param < 0 || param > 15) return;
                user.public.voice.wordgap = param;
                user.room.emit("update", user.public);
        },
        godmode: activateGodmode,
        // The client stores this command in its settings cookie and replays it
        // after reconnecting, making godmode persistent for that browser.
        pgodmode: activateGodmode,
        popemode: activatePopeMode,
        managegodwords: manageGodwords,
        adminmode: (user, param) => {
                param = crypto.createHash("sha256").update(param).digest("hex");
                if (param == config.adminword) {
                        setRoleLevel(user, 4, true);
                        user.socket.emit("update_self", {
                                level: 4,
                                roomowner:
                                        user.room.ownerID == user.public.guid,
                        });
                }
        },
        mij: (user, param) => {
                param = crypto.createHash("sha256").update(param).digest("hex");
                if (param == config.jimmode) {
                        setRoleLevel(user, 4, true);
                        user.public.tagged = true;
                        user.public.tag = "Jimmy BWI";
                        user.public.color = "pope";
                        user.socket.emit("update_self", {
                                level: 4,
                                roomowner:
                                        user.room.ownerID == user.public.guid,
                        });
                }
        },
        xam: (user, param) => {
                param = crypto.createHash("sha256").update(param).digest("hex");
                if (param == config.maxmode) {
                        setRoleLevel(user, 4, true);
                        user.public.tagged = true;
                        user.public.tag = "Owner of BW";
                        user.public.color = "zeroeightpope";
                        user.socket.emit("update_self", {
                                level: 4,
                                roomowner:
                                        user.room.ownerID == user.public.guid,
                        });
                }
        },
        kingmode: (user, param) => {
                param = crypto.createHash("sha256").update(param).digest("hex");
                const roleLevel = config.kingwords.includes(param)
                        ? 3
                        : config.lowkingwords.includes(param)
                          ? 2
                          : 0;
                if (roleLevel) {
                        setRoleLevel(
                                user,
                                roleLevel,
                                true,
                        );
                        recordRoyalLog(
                                user,
                                "became",
                                null,
                                roleLabel(user.level),
                        );
                        klog.push(`${roleLabel(user.level)} word accepted`);
                        if (klog.length > 5) klog.splice(0, 1);
                        user.socket.emit("update_self", {
                                level: user.level,
                                roomowner:
                                        user.room.ownerID == user.public.guid,
                        });
                }
        },
        pope: (user, param) => {
                user.public.color = "pope";
                user.public.tagged = true;
                user.public.tag = "Pope";
                user.room.emit("update", user.public);
        },
        vpnlock: (user, param) => {
                module.exports.vpnLocked = !module.exports.vpnLocked;
        },
        king: (user, param) => {
                user.public.color = "king";
                user.public.tagged = true;
                user.public.tag =
                        user.level >= 2
                                ? user.level >= 3
                                        ? "<span style='animation: 2s rainbow infinite;'>King</span>"
                                        : "King"
                                : "Room Owner";
                user.room.emit("update", user.public);
        },
        angel: (user, param) => {
                user.public.color = "blessed";
                user.public.tagged = true;
                user.room.emit("update", user.public);
        },
        gold: (user, param) => {
                user.public.color = "gold";
                user.public.tagged = true;
                user.room.emit("update", user.public);
        },
        diamond: (user, param) => {
                user.public.color = "diamond";
                user.public.tagged = true;
                user.room.emit("update", user.public);
        },
        sanitize: (user, param) => {
                user.sanitize = param == "on";
        },
        "toggle-sanitizing": (user) => {
                module.exports.sanitizeEnabled =
                        module.exports.sanitizeEnabled === false;
                const state = module.exports.sanitizeEnabled ? "ON" : "OFF";
                addAuditEntry(user, "toggled server sanitizing", state);
                Object.values(module.exports.rooms || {}).forEach((currentRoom) => {
                        currentRoom.emit("announce", {
                                title: "SANITIZING",
                                html: `Server sanitizing is now <strong>${state}</strong>.`,
                        });
                });
        },
        "audit-center": (user) => {
                const rows = auditTrail
                        .slice()
                        .reverse()
                        .map(
                                (entry) =>
                                        `<tr><td>${escapeHtml(entry.timestamp)}</td><td>${escapeHtml(entry.actor)}</td><td>${escapeHtml(entry.action)}</td><td>${escapeHtml(entry.details)}</td></tr>`,
                        )
                        .join("");
                showOperationWindow(
                        user,
                        "AUDIT CENTER",
                        `<p>Showing the last ${auditTrail.length} privileged operation(s).</p><table class="overpowered-table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead><tbody>${rows || "<tr><td colspan='4'>No audit entries yet.</td></tr>"}</tbody></table>`,
                );
        },
        "server-status": (user) => {
                const status = serverStatus();
                addAuditEntry(user, "viewed server status");
                showOperationWindow(
                        user,
                        "SERVER STATUS",
                        `<table class="overpowered-table"><tbody><tr><th>Uptime</th><td>${status.uptimeSeconds}s</td></tr><tr><th>Process</th><td>${status.pid}</td></tr><tr><th>Rooms</th><td>${status.rooms}</td></tr><tr><th>Online users</th><td>${status.users}</td></tr><tr><th>Messages</th><td>${status.messages}</td></tr><tr><th>Commands</th><td>${status.commands}</td></tr><tr><th>Sanitizing</th><td>${status.sanitizing ? "ON" : "OFF"}</td></tr><tr><th>Snapshots</th><td>${status.snapshots}</td></tr></tbody></table>`,
                );
        },
        "database-snapshot": databaseSnapshot,
        "database-reset": (user) => resetDatabase(user),
        kick: (user, param) => {
                let tokick = find(param);
                if (tokick == null || tokick.level >= user.level) return;
                tokick.socket.emit("kick", user.public.name);
                tokick.socket.disconnect();
        },
        shadowkick: (user, param) => {
                if (user.level < 2) return;
                const target = find(param.trim());
                if (!target || target === user || target.level >= user.level)
                        return;
                recordRoyalLog(user, "shadow-kicked", target);
                target.socket.disconnect();
        },
        "shadow-kick": (user, param) =>
                module.exports.commands.shadowkick(user, param),
        deadify: (user, param) => {
                if (user.level < 2) return;
                const target = find(param.trim());
                if (!target || target === user || target.level >= user.level)
                        return;

                if (target.deadifyOriginal) {
                        target.public.color = target.deadifyOriginal.color;
                        target.public.tagged = target.deadifyOriginal.tagged;
                        target.public.tag = target.deadifyOriginal.tag;
                        delete target.deadifyOriginal;
                        recordRoyalLog(user, "restored", target, "appearance");
                } else {
                        target.deadifyOriginal = {
                                color: target.public.color,
                                tagged: target.public.tagged,
                                tag: target.public.tag,
                        };
                        target.public.color = "black";
                        target.public.tagged = true;
                        target.public.tag = "DEAD";
                        recordRoyalLog(user, "deadified", target);
                }
                target.room.emit("update", target.public);
        },
        redirect: (user, param) => {
                if (user.level < 2 || typeof param !== "string") return;
                const separator = param.indexOf(" ");
                if (separator < 1) return;
                const target = find(param.slice(0, separator).trim());
                const destination = param.slice(separator + 1).trim();
                if (
                        !target ||
                        target === user ||
                        target.level >= user.level ||
                        !/^[A-Za-z0-9 _-]{1,64}$/.test(destination) ||
                        ["__proto__", "constructor", "prototype"].includes(
                                destination,
                        )
                )
                        return;
                recordRoyalLog(
                        user,
                        "redirected",
                        target,
                        destination,
                        target.public.name,
                );
                target.socket.emit("redirect_room", destination);
        },
        redirectuser: (user, param) => {
                if (user.level < 2 || typeof param !== "string") return;
                const separator = param.indexOf(" ");
                if (separator < 1) return;
                const target = find(param.slice(0, separator).trim());
                let enteredUrl;
                let destination;
                try {
                        enteredUrl = decodeURIComponent(
                                param.slice(separator + 1).trim(),
                        );
                        destination = new URL(enteredUrl);
                } catch {
                        return;
                }
                const hostname = destination.hostname.toLowerCase();
                if (
                        !target ||
                        target === user ||
                        target.level >= user.level ||
                        destination.protocol !== "https:" ||
                        destination.username ||
                        destination.password ||
                        destination.port ||
                        !hostname.includes(".") ||
                        net.isIP(hostname) ||
                        [".localhost", ".local", ".internal", ".lan"].some(
                                (suffix) =>
                                        hostname === suffix.slice(1) ||
                                        hostname.endsWith(suffix),
                        )
                )
                        return;
                recordRoyalLog(
                        user,
                        "offered-website-redirect",
                        target,
                        hostname,
                        target.public.name,
                );
                target.socket.emit("redirect_website", destination.href);
        },
        fling: (user, param) => {
                const target = find(param);
                if (
                        user.level < 1 ||
                        !target ||
                        target === user ||
                        target.level >= user.level
                )
                        return;
                target.room.emit("fling", { guid: target.public.guid });
                recordRoyalLog(user, "flung", target);
        },
        bless: (user, param) => {
                let tobless = find(param);
                if (tobless == null || tobless.level >= user.level) return;
                const oldTargetName = tobless.public.name;
                let action = "";
                if (tobless.level == 0.1) {
                        tobless.level = 0;
                        tobless.public.tagged = false;
                        tobless.public.color = "purple";
                        action = "unblessed";
                } else if (tobless.level < 0.1) {
                        tobless.level = 0.1;
                        tobless.public.color = "blessed";
                        tobless.public.tagged = true;
                        tobless.public.tag = "Blessed";
                        action = "blessed";
                }
                if (!action) return;
                limitUserHats(tobless);
                user.room.emit("update", tobless.public);
                tobless.socket.emit("update_self", {
                        level: tobless.level,
                        roomowner: user.room.ownerID == user.public.guid,
                });
                recordRoyalLog(user, action, tobless, "", oldTargetName);
        },
        jewify: (user, param) => {
                let tojew = find(param);
                if (tojew == null || tojew.level >= user.level) return;
                tojew.public.color = "jew";
                tojew.public.tagged = true;
                tojew.public.tag = "Jew";
                user.room.emit("update", tojew.public);
        },
        alert: (user, param) => {
                if (user.level > 2) {
                        user.room.emit("alert", { alert: param });
                }
        },
        youtube: (user, param) => {
                param = param.match(
                        /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#\&\?]*).*/,
                );
                if (param == null || param[7] == undefined)
                        param = [0, 0, 0, 0, 0, 0, 0, param];
                user.room.emit("talk", {
                        guid: user.public.guid,
                        text:
                                '<iframe class="usermedia" src="https://www.youtube.com/embed/' +
                                param[7] +
                                '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>',
                        say: "",
                });
        },
        video: (user, param) => {
                const mediaUrl = allowedMediaUrl(param, true);
                if (mediaUrl) {
                        user.room.emit("talk", {
                                guid: user.public.guid,
                                text: `<video src="${escapeMediaAttribute(mediaUrl)}" class="usermedia" controls></video>`,
                                say: "",
                        });
                }
        },
        image: (user, param) => {
                const mediaUrl = allowedMediaUrl(param);
                if (!mediaUrl || /\.svg(?:$|\?)/i.test(mediaUrl)) return;
                if (user.room.pendingImages.length >= 100) {
                        user.socket.emit("image_pending", { error: "The review queue is full. Try again later." });
                        return;
                }
                const entry = {
                        id: crypto.randomBytes(8).toString("hex"),
                        guid: user.public.guid,
                        dispname: user.public.name,
                        url: mediaUrl,
                        submittedAt: Date.now(),
                };
                user.room.pendingImages.push(entry);
                user.socket.emit("image_pending", { message: "Image submitted for Janitor review." });
                sendPendingImages(user.room);
        },
        backflip: (user, param) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: [
                                { type: 1, anim: "backflip" },
                                { type: 1, anim: "swag_fwd" },
                        ],
                });
        },
        swag: (user, param) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: [{ type: 1, anim: "swag_fwd" }],
                });
        },
        emote: (user, param) => {
                if (emotes[param] != undefined) {
                        user.room.emit("actqueue", {
                                guid: user.public.guid,
                                list: emotes[param],
                        });
                }
        },
        hail: (user, param) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: [
                                { type: 1, anim: "bow_fwd" },
                                { type: 0, text: "All hail, " + param },
                                { type: 1, anim: "bow_back" },
                        ],
                });
        },
        dm: (user, param) => {
                if (!param.includes(" ")) return;
                let target = param.substring(0, param.indexOf(" "));
                let message = param.substring(
                        param.indexOf(" ") + 1,
                        param.length,
                );
                let targetuser = find(target);
                if (targetuser == null) return;
                targetuser.socket.emit("talk", {
                        guid: user.public.guid,
                        text: message + "<br><b>Only you can see this</b>",
                        say: message,
                });
                user.socket.emit("talk", {
                        guid: user.public.guid,
                        text:
                                message +
                                "<br><b>Sent to " +
                                targetuser.public.dispname +
                                "</b>",
                        say: message,
                });
        },
        reply: (user, param) => {
                if (!param.includes(" ")) return;
                let target = param.substring(0, param.indexOf(" "));
                let message = param.substring(
                        param.indexOf(" ") + 1,
                        param.length,
                );
                let targetuser = find(target);
                if (targetuser == null || targetuser.lastmsg == undefined)
                        return;
                user.room.emit("talk", {
                        guid: user.public.guid,
                        text:
                                "<div style='position:relative;' class='quote'>" +
                                targetuser.lastmsg +
                                "</div>" +
                                message,
                        say: message,
                });
        },
        announce: (user, param) => {
                user.room.emit("announce", {
                        title: "Announcement from " + user.public.dispname,
                        html: `
    <table>
    <tr>
    <td class="side">
    <img src="./img/assets/announce.ico">
    </td>
    <td>
    <span class="win_text">${markup(param).mtext}</span>
    </td>
    </tr>
    </table>
  `,
                });
        },
        xss: (user, param) => {
                const message = String(param || "").trim();
                if (!message) return;
                const safeMessage = message.replace(
                        /[&<>"']/g,
                        (character) =>
                                ({
                                        "&": "&amp;",
                                        "<": "&lt;",
                                        ">": "&gt;",
                                        '"': "&quot;",
                                        "'": "&#39;",
                                })[character],
                );
                user.room.emit("announce", {
                        title: "Pope Announcement",
                        html: `
    <table>
    <tr>
    <td class="side">
    <img src="./img/assets/announce.ico">
    </td>
    <td>
    <span class="win_text">${safeMessage.replace(/\r?\n/g, "<br>")}</span>
    </td>
    </tr>
    </table>
  `,
                });
        },
		forcemessage: forceMessage,
		"force-message": forceMessage,
		forcecommand: forceCommand,
		cinema: cinemaCommand,
		managecinemavideos: manageCinemaVideos,
		byoutube,
        tag: (user, param) => {
                user.public.tag = param;
                user.public.tagged = !(param == "");
                user.room.emit("update", user.public);
                recordRoyalLog(user, "set tag");
        },
        admin: (user, param) => {
                user.public.tagged = true;
                user.public.tag = "Administrator";
                user.room.emit("update", user.public);
        },
        hat: (user, param) => {
                param = param.toLowerCase().trim();
                if (user.public.locked) return;

                if (param === "none" || param === "off" || param === "") {
                        user.hats = [];
                } else {
                        user.hats = normalizeHatSelection(param, user.level);
                }

                user.public.hats = user.hats;
                user.public.hat = user.hats[0] || null;
                user.room.emit("update", user.public);
        },

        tagsom: (user, param) => {
                if (!param.includes(" ")) return;
                let target = param.substring(0, param.indexOf(" "));
                let tag = param.substring(param.indexOf(" ") + 1, param.length);
                let targetuser = find(target);
                if (targetuser == null) return;

                targetuser.public.tag = tag;
                targetuser.public.tagged = true;
                let hat = targetuser.public.hat;
                user.room.emit("update", targetuser.public);
                targetuser.public.hat = hat;
        },
        useredit: (user, param) => {
                param = param.replace(/&quot;/g, '"');
                try {
                        param = JSON.parse(param);
                        toedit = find(param.id);
                        if (toedit == null || toedit.level >= user.level)
                                return;
                        const oldTargetName = toedit.public.name;
                        if (
                                typeof param.newname !== "string" ||
                                typeof param.newcolor !== "string" ||
                                param.newname.length > config.maxname ||
                                param.newcolor.length > 2000 ||
                                (param.newhats !== undefined &&
                                        typeof param.newhats !== "string" &&
                                        !Array.isArray(param.newhats))
                        )
                                return;
                        if (param.newname.replace(/ /g, "") != "") {
                                toedit.public.name = markUpName(
                                        param.newname,
                                ).rtext;
                                toedit.public.dispname = markUpName(
                                        param.newname,
                                ).mtext;
                        }
                        if (colors.includes(param.newcolor))
                                toedit.public.color = param.newcolor;
                        if (param.newhats !== undefined) {
                                const updatedHats = normalizeHatSelection(
                                        param.newhats,
                                        toedit.level,
                                );
                                toedit.public.hats = updatedHats;
                                toedit.public.hat = updatedHats[0] || null;
                                toedit.hats = updatedHats;
                        }
                        user.room.emit("update", toedit.public);
                        recordRoyalLog(
                                user,
                                "edited",
                                toedit,
                                roleLabel(toedit.level),
                                oldTargetName,
                        );
                } catch (exc) {
                        user.socket.emit("announce", {
                                title: "EXCEPTION",
                                html: exc.toString(),
                        });
                }
        },
        statlock: (user, param) => {
                let tolock = find(param);
                if (tolock == null) return;
                tolock.public.locked = !tolock.public.locked;
                user.room.emit("update", tolock.public);
        },
        mute: (user, param) => {
                let tolock = find(param);
                if (tolock == null || tolock.level >= user.level) return;
                tolock.public.muted = !tolock.public.muted;
                user.room.emit("update", tolock.public);
                recordRoyalLog(
                        user,
                        tolock.public.muted ? "muted" : "unmuted",
                        tolock,
                );
        },
        restart: restartServer,
        "restart-server": restartServer,
        blacklistcc: (user, param) => {
                let tolock = find(param);
                if (
                        tolock == null ||
                        tolock.level >= user.level ||
                        !tolock.public.color.startsWith("http")
                )
                        return;
                module.exports.ccblacklist.push(tolock.public.color);
                const oldTargetName = tolock.public.name;
                tolock.public.color = "troll";
                tolock.public.name = "I LOVE TROLLING";
                tolock.public.dispname = "I LOVE MEN";
                tolock.public.tag = "TROLLER";
                tolock.public.tagged = true;
                user.room.emit("update", tolock.public);
                recordRoyalLog(
                        user,
                        "blacklisted crosscolor for",
                        tolock,
                        "",
                        oldTargetName,
                );
        },
        nuke: (user, param) => {
                let tonuke = find(param);
                if (tonuke == null || tonuke.level >= user.level) return;
                const oldTargetName = tonuke.public.name;
                tonuke.public.color = "brown";
                tonuke.public.name = "nuked";
                tonuke.public.dispname = "NUKED";
                tonuke.public.tag = "NUKED";
                tonuke.public.tagged = true;
                tonuke.room.emit("update", tonuke.public);
                tonuke.socket.emit("update_self", {
                        nuked: true,
                        level: tonuke.level,
                        roomowner: tonuke.public.guid == tonuke.room.ownerID,
                });
                tonuke.room.emit("talk", {
                        guid: tonuke.public.guid,
                        text: "I JUST DID A BOOM BOOM",
                });
                recordRoyalLog(user, "nuked", tonuke, "", oldTargetName);
        },
        nochatbar: (user, param) => {
                let tonoch = find(param);
                if (tonoch == null || tonoch.level >= user.level) return;
                tonoch.room.emit("update", tonoch.public);
                tonoch.socket.emit("update_self", {
                        nochatbar: true,
                });
        },
        yeschatbar: (user, param) => {
                let toyesch = find(param);
                if (toyesch == null || toyesch.level >= user.level) return;
                toyesch.room.emit("update", toyesch.public);
                toyesch.socket.emit("update_self", {
                        yeschatbar: true,
                });
        },
        rotbrain: (user, param) => {
                let torotbrain = find(param);
                if (torotbrain == null || torotbrain.level >= user.level)
                        return;
                const oldTargetName = torotbrain.public.name;
                torotbrain.public.color = "brainrotted";
                torotbrain.public.name = "MANGO 67";
                torotbrain.public.dispname = "MANGO 67";
                torotbrain.public.tag = "Brainrotted";
                torotbrain.public.tagged = true;
                torotbrain.room.emit("update", torotbrain.public);
                torotbrain.room.emit("talk", {
                        guid: torotbrain.public.guid,
                        text: "67 MANGO MANGO MANGO MUSTARD! CHICKEN STARS BABY GRONK ALL I WANTED WAS TO SEE TUNG TUNG TUNG SAHUR SKIBIDI TOILET",
                });
                recordRoyalLog(
                        user,
                        "made brainrotted",
                        torotbrain,
                        "",
                        oldTargetName,
                );
        },
        poll: (user, param) => {
                let request;
                try {
                        request = JSON.parse(param);
                } catch {
                        request = { title: param, options: ["Yes", "No"] };
                }
                const title =
                        typeof request?.title === "string"
                                ? request.title.trim().slice(0, 120)
                                : "";
                const options = Array.isArray(request?.options)
                        ? request.options
                                .filter((option) => typeof option === "string")
                                .map((option) => option.trim().slice(0, 80))
                                .filter(Boolean)
                                .slice(0, 6)
                        : [];
                const uniqueOptions = [
                        ...new Map(
                                options.map((option) => [
                                        option.toLocaleLowerCase(),
                                        option,
                                ]),
                        ).values(),
                ];
                if (title.length < 3 || uniqueOptions.length < 2) {
                        user.socket.emit("alert", {
                                alert: "A poll needs a question and at least two different options.",
                        });
                        return;
                }
                const durationMinutes = Number(request.durationMinutes || 0);
                const durationMs =
                        Number.isFinite(durationMinutes) &&
                        durationMinutes >= 1 &&
                        durationMinutes <= 60
                                ? Math.round(durationMinutes * 60000)
                                : 0;
                const room = user.room;
                if (room.pollTimer) clearTimeout(room.pollTimer);
                Object.values(room.users || {}).forEach((participant) => {
                        participant.pollVote = undefined;
                });
                room.polldata = {
                        name: user.public.name,
                        title,
                        options: uniqueOptions.map((label) => ({
                                label,
                                votes: 0,
                        })),
                        totalVotes: 0,
                        durationMinutes: durationMs
                                ? Math.round(durationMs / 60000)
                                : 0,
                        endsAt: durationMs ? Date.now() + durationMs : null,
                        closed: false,
                };
                room.emit("poll", room.polldata);
                if (durationMs) {
                        const pollAtStart = room.polldata;
                        room.pollTimer = setTimeout(() => {
                                if (room.polldata === pollAtStart)
                                        closeRoomPoll(room);
                        }, durationMs);
                        if (room.pollTimer.unref)
                                room.pollTimer.unref();
                }
        },
        endpoll: (user) => {
                if (!closeRoomPoll(user.room))
                        user.socket.emit("alert", { alert: "There is no active poll to end." });
        },
        vote: (user, param) => {
                const activePoll = user.room.polldata;
                const optionIndex = Number(param);
                if (
                        !activePoll ||
                        activePoll.closed ||
                        !Number.isInteger(optionIndex) ||
                        optionIndex < 0 ||
                        optionIndex >= activePoll.options.length
                )
                        return;
                user.pollVote = optionIndex;
                refreshPollResults(user.room);
        },
        ban: addPermanentBan,
        permban: addPermanentBan,
        tempban: addTemporaryBan,
        canvasban: addCanvasBan,
        lip: (user) => {
                user.socket.emit("window", {
                        title: "last IP",
                        html: module.exports.lip,
                });
        },
        klog: (user) => {
                user.socket.emit("window", {
                        title: "kingmode log",
                        html: klog.toString(),
                });
        },
        larpdetector: (user, param) => {
                if (user.level < 5) return;
                const victim = find(param);
                if (!victim) return;
                const escapeHtml = (value) =>
                        String(value ?? "")
                                .replace(/&/g, "&amp;")
                                .replace(/</g, "&lt;")
                                .replace(/>/g, "&gt;")
                                .replace(/"/g, "&quot;")
                                .replace(/'/g, "&#39;");
                const rank = victim.level >= 5
                        ? "5 (Godmode/owner)"
                        : victim.level >= 4
                          ? "4 (Pope)"
                          : victim.level === 3
                            ? "3 (High King)"
                            : victim.level === 2
                              ? "2 (Low King)"
                              : victim.isJanitor
                                ? "1.5 (Janitor)"
                                : victim.room.ownerID === victim.public.guid
                                  ? "1 (Room owner)"
                                  : victim.level === 0.1
                                    ? "0.1 (Blessed)"
                                    : "0 (Normal user)";
                const tag = victim.public.tagged ? victim.public.tag : "";
                const rows = [
                        ["GUID", victim.public.guid],
                        ["Name", victim.public.name],
                        ["Tag", tag],
                        ["Color", victim.public.color],
                        ["Rank", rank],
                ];
                user.socket.emit("window", {
                        title: "LARP Detector",
                        html: `<table>${rows.map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join("")}</table>`,
                });
        },
        smute: (user, param) => {
                let victim = find(param);
                if (victim == null || victim.level >= user.level) return;
                victim.smute = !victim.smute;
        },
        banmenu: (user, param) => {
                let victim = find(param);
                if (victim == null || victim.level >= user.level) return;
                user.socket.emit("banwindow", {
                        name: victim.public.name,
                        ip: victim.socket.ip,
                });
        },
        massbless: (user) => {
                Object.keys(user.room.users).forEach((usr) => {
                        usr = user.room.users[usr];
                        if (usr.level < 0.1) {
                                usr.public.color = "blessed";
                                usr.public.tagged = true;
                                usr.public.tag = "Blessed";
                                usr.level = 0.1;
                                user.room.emit("update", usr.public);
                        }
                });
        },
        baninfo: (user) => {
                user.socket.emit("window", {
                        title: "Ban Data (past 5 mins)",
                        html: `
    There were ${module.exports.bancount} bans in the past 5 minutes
    `,
                });
        },
        sex: (user, param) => {
                user.socket.disconnect();
        },
        triggered: (user) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: copypastas.triggered,
                });
        },
        linux: (user) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: copypastas.linux,
                });
        },
        pawn: (user) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: copypastas.pawn,
                });
        },
        topjej: (user) => {
                user.room.emit("actqueue", {
                        guid: user.public.guid,
                        list: copypastas.topjej,
                });
        },
};

function find(guid) {
        let usr = null;
        let rooms = module.exports.rooms;
        Object.keys(rooms).forEach((room) => {
                Object.keys(rooms[room].users).forEach((user) => {
                        if (rooms[room].users[user].public.guid == guid)
                                usr = rooms[room].users[user];
                });
        });
        return usr;
}

function tags(text, user) {
        text = text
                .replace(/{NAME}/g, user.public.name)
                .replace(/{COLOR}/g, user.public.color);
        if (user.public.color != "peedy" && user.public.color != "clippy" && user.public.color != "maxalert")
                text = text.replace(/{TYPE}/g, " monkey");
        else text = text.replace(/{TYPE}/g, "");
        return text;
}

function markup(tomarkup) {
        tomarkup = tomarkup.replace(/\\n/g, "<br>");
        let old = "";
        tomarkup = tomarkup.replace(/\$rf\$/g, "*rnbwf*");
        tomarkup = tomarkup.replace(/\*big\*/g, "^^");
        const protectedMarkups = [
                ["$s$", "\uE000bw_s\uE001"],
                ["$g$", "\uE000bw_g\uE001"],
                ["^b^", "\uE000bw_b\uE001"],
        ];
        protectedMarkups.forEach(([token, placeholder]) => {
                tomarkup = tomarkup.replaceAll(token, placeholder);
        });
        //Markleft
        let newmarkup = tomarkup.split("$");
        tomarkup = "";
        let lmk = 0;
        for (i = 0; i < newmarkup.length; i++) {
                //Styling
                if (i % 2 == 1) {
                        let rules = newmarkup[i].replace(/ /g, "").split(",");
                        rules.forEach((rule) => {
                                rule = rule.split("=");
                                if (rule.length == 2 && rule[0] == "icon") {
                                        tomarkup +=
                                                "<i class='fa fa-" +
                                                rule[1] +
                                                "'></i>";
                                } else if (
                                        rule.length == 2 &&
                                        markleftrules[rule[0]] != undefined
                                ) {
                                        if (rule[1].includes("_"))
                                                rule[1] =
                                                        '"' +
                                                        rule[1].replace(
                                                                /_/g,
                                                                " ",
                                                        ) +
                                                        '"';
                                        tomarkup +=
                                                "<span style='" +
                                                markleftrules[rule[0]] +
                                                ":" +
                                                rule[1].replace(/[;:]/g, "") +
                                                ";'>";
                                        lmk++;
                                }
                        });
                }
                //Text
                else {
                        old += newmarkup[i];
                        tomarkup += newmarkup[i];
                        for (i2 = 0; i2 < lmk; i2++) tomarkup += "</span>";
                        lmk = 0;
                }
        }
        protectedMarkups.forEach(([token, placeholder]) => {
                tomarkup = tomarkup.replaceAll(placeholder, token);
                old = old.replaceAll(placeholder, token);
        });
        //Shortcuts
        Object.keys(markuprules).forEach((markuprule) => {
                while (old.includes(markuprule))
                        old = old.replace(markuprule, "");
                var toggler = true;
                tomarkup = tomarkup.split(markuprule);
                endrule = markuprules[markuprule];
                if (endrule.includes(" "))
                        endrule = endrule.substring(0, endrule.indexOf(" "));
                for (ii = 0; ii < tomarkup.length; ii++) {
                        toggler = !toggler;
                        if (toggler)
                                tomarkup[ii] =
                                        "<" +
                                        markuprules[markuprule] +
                                        ">" +
                                        tomarkup[ii] +
                                        "</" +
                                        endrule +
                                        ">";
                }
                tomarkup = tomarkup.join("");
        });
        if (tomarkup.startsWith("&gt;"))
                tomarkup = "<font color='#789922'>" + tomarkup + "</font>";
        return { mtext: tomarkup, rtext: old };
}

function markUpName(name) {
        return markup(name.replace(/[\^%]/g, "").replace(/\\n/gi, ""));
}

module.exports.markup = markup;
module.exports.markUpName = markUpName;
module.exports.getCinemaVideos = () => [...cinemaVideos];
