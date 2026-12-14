var $ = (a) => {
    return document.getElementById(a);
};
let idcounter = 0;
let moving = false;
let target;
let announcements = [];
let poll;
let roomBrowserWindow;
let cinemaManagerWindow;
let isCinemaRoom = false;
let cinemaVideos = [];
let cinemaCurrentVideoId = "";
let cinemaPlaybackId = 0;
let cinemaHistory = [];
const cinemaHistoryLimit = 20;
const cinemaHistoryStorageKey = "avalon-cinema-history";
const favoriteRoomStorageKey = "avalon-favorite-rooms";
function readCinemaHistory() {
    try {
        const stored = JSON.parse(
            window.localStorage.getItem(cinemaHistoryStorageKey) || "[]",
        );
        return Array.isArray(stored)
            ? stored
                  .filter(
                      (entry) =>
                          entry &&
                          typeof entry.videoId === "string" &&
                          /^[A-Za-z0-9_-]{11}$/.test(entry.videoId) &&
                          Number.isFinite(entry.startedAt),
                  )
                  .slice(-cinemaHistoryLimit)
            : [];
    } catch {
        return [];
    }
}
function saveCinemaHistory() {
    try {
        window.localStorage.setItem(
            cinemaHistoryStorageKey,
            JSON.stringify(cinemaHistory),
        );
    } catch {
        // Keep this viewer's history for the current session if storage is blocked.
    }
}
async function hashRoleWordLocally(word) {
    const digest = await window.crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(word),
    );
    return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}
const isValidFavoriteRoom = (roomId) =>
    typeof roomId === "string" &&
    /^[A-Za-z0-9 _-]{1,64}$/.test(roomId) &&
    !["__proto__", "constructor", "prototype"].includes(roomId);
const readFavoriteRooms = () => {
    try {
        const stored = JSON.parse(
            window.localStorage.getItem(favoriteRoomStorageKey) || "[]",
        );
        return Array.isArray(stored)
            ? [...new Set(stored.filter(isValidFavoriteRoom))].slice(0, 50)
            : [];
    } catch {
        return [];
    }
};
let favoriteRooms = readFavoriteRooms();
let showFavoriteRoomsOnly = false;
function toggleFavoriteRoom(roomId) {
    if (!isValidFavoriteRoom(roomId)) return;
    favoriteRooms = favoriteRooms.includes(roomId)
        ? favoriteRooms.filter((favorite) => favorite !== roomId)
        : [...favoriteRooms, roomId].slice(-50);
    try {
        window.localStorage.setItem(
            favoriteRoomStorageKey,
            JSON.stringify(favoriteRooms),
        );
    } catch {
        // Keep favorites available for this session if storage is blocked.
    }
}
function movestart(mouse, self) {
    if (moving) return;
    if (mouse.touches != undefined) mouse = mouse.touches[0];
    target = self;
    //Find offset of mouse to target
    target.offsetx = mouse.clientX - target.x;
    target.offsety = mouse.clientY - target.y;
    target.lx = target.x;
    target.ly = target.y;
    //Enable moving
    moving = window.cont == undefined;
}

const hatAssetFiles = [
    "3dglasses.png",
    "8.webp",
    "ant.webp",
    "astronaut_1.webp",
    "astronaut.webp",
    "aids.webp",
    "back.webp",
    "ballet.webp",
    "beard.png",
    "beard.webp",
    "bear.webp",
    "bfdi.webp",
    "bfdisad.webp",
    "bieber.webp",
    "bluebowtie.webp",
    "Bonzi_Shirt.webp",
    "bowtie.webp",
    "bucket.webp",
    "bull.webp",
    "bwi.webp",
    "bush.webp",
    "cake.webp",
    "cap blue.webp",
    "cape.webp",
    "cap.webp",
    "cauldron.webp",
    "chain.webp",
    "chef_1.webp",
    "chef.webp",
    "cigar.webp",
    "clippy_1.webp",
    "clippy.webp",
    "clown.webp",
    "cobby.webp",
    "cowboy.webp",
    "crowd.webp",
    "dank.webp",
    "demonmask.webp",
    "decorated.webp",
    "diamondchain.webp",
    "dog.webp",
    "elon.webp",
    "emeraldhat.webp",
    "epic.webp",
    "evilkitty.webp",
    "evil.webp",
    "frankenstein.webp",
    "gamer.webp",
    "gangster.webp",
    "goldhat.webp",
    "glasses.webp",
    "glitch.webp",
    "greenhat.webp",
    "gromit.webp",
    "grrrrrrrrrrrrrrrrrrrrrrrr.webp",
    "gun.webp",
    "hacker.webp",
    "headphones_1.webp",
    "headphones.webp",
    "hiimstickman.webp",
    "hockey.webp",
    "horse.webp",
    "illuminati2.webp",
    "illuminati.webp",
    "kamala.webp",
    "kfc.webp",
    "king2.webp",
    "king.webp",
    "kitty.webp",
    "lovecats.webp",
    "luigi.webp",
    "maga.webp",
    "mario2.webp",
    "mario.webp",
    "megatron.webp",
    "mrkrabs.png",
    "mrkrabs.webp",
    "mustache.webp",
    "niko.webp",
    "ninja_1.webp",
    "ninja.webp",
    "nopupil.webp",
    "northkorea.webp",
    "obama.webp",
    "opalchain.webp",
    "palestine.webp",
    "pan.webp",
    "party.webp",
    "patrick.webp",
    "pirate.webp",
    "plauge.webp",
    "police.webp",
    "pot.webp",
    "premium.webp",
    "propeller.webp",
    "pumpkin.webp",
    "purplehat.webp",
    "ragederp.png",
    "redhat.webp",
    "rudolph.webp",
    "santa.webp",
    "satan.webp",
    "scarf.webp",
    "scarf2.webp",
    "scorp.webp",
    "shirt.webp",
    "soldier.webp",
    "speed.webp",
    "sponge.webp",
    "sprout.webp",
    "squiddy.png",
    "squiddy.webp",
    "stare.webp",
    "tinymario.webp",
    "tophat.webp",
    "troll.webp",
    "trollsad.webp",
    "ushanka.webp",
    "unicorn.webp",
    "yahu.webp",
    "pot2.png",
    "scared.png",
    "shockedepic.png",
    "smile.png",
    "benson.png",
    "blueepic.png",
    "caesar.png",
    "doggis.png",
    "dqworker.png",
    "dumbepic.png",
    "dunkinworker.png",
    "kfcworker.webp",
    "mcworker.png",
    "megavolania.png",
    "monocle.png",
    "virginity.png",
    "diamondcrown.png",
    "emeraldchain.png",
    "glitchcrown.png",
    "rainbowglitch.webp",
    "rainbowhat.webp",
    "diamondhat.webp",
    "greenpupils.webp",
    "headphones3.webp",
    "qmark.webp",
    "redcrown.webp",
    "redpupils.webp",
    "silverfedora.webp",
    "bluehat.webp",
    "bluepupils.webp",
    "windows.webp",
    "headphones2.webp",
    "whiteobama.webp",
    "whitehat.webp",
    "witch.webp",
    "wizard.webp",
    "yellowcowboyhat.webp",
    "yellowhair.webp",
    "yellowhat.webp",
    "elf.webp",
];
const hatIdForFile = (file) => {
    const stem = file.replace(/\.[^.]+$/, "");
    return stem.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
};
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
const hatIdCounts = new Map();
hatAssetFiles.forEach((file) => {
    const id = hatIdForFile(file);
    hatIdCounts.set(id, (hatIdCounts.get(id) || 0) + 1);
});
const hats = Object.fromEntries(
    hatAssetFiles.map((file) => {
        const id = hatIdForFile(file);
        const uniqueId =
            hatIdCounts.get(id) > 1
                ? `${id}-${file.split(".").pop().toLowerCase()}`
                : id;
        return [uniqueId, `/img/hats/${encodeURIComponent(file)}`];
    }),
);
bonziworldKrHatIds.forEach((id) => {
    if (!hats[id]) {
        hats[id] = `https://bonziworld.kr/img/bonzi/${encodeURIComponent(id)}.webp`;
    }
});
window.hats = hats;
class msWindow {
    constructor(title, html, x, y, width, height, buttons) {
        this.x = x;
        this.y = y;
        this.toppad = 0;
        this.w = !width ? "auto" : width;
        this.h = !height ? "auto" : height;
        this.lx = x;
        this.ly = y;
        this.id = idcounter + "w";
        let btncounter = 0;
        idcounter++;
        if (buttons == undefined) buttons = [{ name: "CLOSE" }];
        html += "<center class='buttonbar'>";
        buttons.forEach((button) => {
            html +=
                "<button class='msBtn' id='" +
                this.id +
                "b" +
                btncounter +
                "'>" +
                button.name +
                "</button> &nbsp; ";
            button.id = btncounter;
            btncounter++;
        });
        html += "</center>";
        document.getElementsByTagName("body")[0].insertAdjacentHTML(
            "beforeend",
            `
            <div id='` +
                this.id +
                `p' style='top:` +
                y +
                `;left:` +
                x +
                `;height: ` +
                height +
                `px;width: ` +
                width +
                `px;max-width: 80%;' class='msWindow_cont'>
            <p id="` +
                this.id +
                `t" class='msWindow_title'>` +
                title +
                ` &nbsp; <button class="log_close" id='` +
                this.id +
                `close'></button></p>
            <div class='msWindow_body'>` +
                html +
                `</div>
            </div>
            `,
        );
        //Button function handler
        buttons.forEach((button) => {
            $(this.id + "b" + button.id).onclick = () => {
                if (button.callback != undefined) button.callback();
                this.kill();
            };
        });
        $(this.id + "close").onclick = () => {
            this.kill();
        };
        //Move starter
        $(this.id + "t").addEventListener("mousedown", (mouse) => {
            movestart(mouse, this);
        });
        $(this.id + "t").addEventListener("touchstart", (mouse) => {
            movestart(mouse.touches[0], this);
        });
        this.w = $(this.id + "p").clientWidth + 10;
        this.h = $(this.id + "p").clientHeight;
        this.check();

        //If x y undefined, center
        if (x == undefined && y == undefined) {
            this.y = innerHeight / 2 - $(this.id + "p").clientHeight / 2;
            this.x = innerWidth / 2 - $(this.id + "p").clientWidth / 2;
            $(this.id + "p").style.top = this.y;
            $(this.id + "p").style.left = this.x;
        }

        //Force constant width
        $(this.id + "p").style.width = this.w;
    }
    update() {
        $(this.id + "p").style.left = this.x;
        $(this.id + "p").style.top = this.y;
    }
    kill() {
        $(this.id + "p").remove();
        if (announcements.includes(this))
            announcements.splice(announcements.indexOf(this), 1);
        else if (poll == this) poll = undefined;
        delete this;
    }
    check() {
        if (this.x < 0) this.x = 0;
        else if (this.x > innerWidth - this.w - 25)
            this.x = innerWidth - this.w - 25;
        if (this.y < 0) this.y = 0;
        else if (this.y > innerHeight - this.h - 50)
            this.y = innerHeight - this.h - 50;
        this.update();
    }
}
var jsnotified = false;
async function getClipboard() {
    try {
        const text = await navigator.clipboard.readText();
        return text;
    } catch (err) {
        console.error("Failed to read clipboard contents: ", err);
    }
}

async function clipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch (err) {
        console.error("Failed to copy text:", err);
    }
}

(() => {
    let socket = io(location.href);
    delete io;
    let error_id = "error_disconnect";
    let level = 0;
    let isJanitor = false;
    let selfGuid = "";
    let welcomeversion = 8;
    let typestate = 0;
    let room = "";
    let minx = 0;
    //0 = normal, 1 = DM, 2 = reply
    window.talkstate = 0;
    let talktarget = undefined;
    let mobile = innerWidth <= 560;
    let stage;
    const agents = {};
    const roleIcons = {
        "local-host": {
            icon: "fa-solid fa-house-laptop",
            label: "Server",
            className: "role-icon-local-host",
        },
        "low-king": {
            icon: "fa-solid fa-crown",
            label: "King",
            className: "role-icon-low-king",
        },
        "high-king": {
            icon: "fa-solid fa-crown",
            label: "High King",
            className: "role-icon-high-king",
        },
        pope: {
            icon: "fa-solid fa-gavel",
            label: "Pope",
            className: "role-icon-pope",
        },
        janitor: {
            icon: "fa-solid fa-broom",
            label: "Janitor",
            className: "role-icon-janitor",
        },
        godmode: {
            label: "Godmode",
            className: "role-icon-godmode",
            customSvg: true,
        },
    };
    function updateRoleIcon(guid, role) {
        const icon = $(guid + "ri");
        if (!icon) return;
        const roleInfo = roleIcons[role];
        if (!roleInfo) {
            icon.style.display = "none";
            icon.className = "role-icon";
            icon.replaceChildren();
            icon.removeAttribute("aria-label");
            icon.removeAttribute("title");
            return;
        }
        icon.className = "role-icon " + roleInfo.className;
        icon.replaceChildren();
        if (roleInfo.customSvg) {
            const ns = "http://www.w3.org/2000/svg";
            const svg = document.createElementNS(ns, "svg");
            svg.setAttribute("viewBox", "0 0 24 24");
            svg.setAttribute("class", "role-icon-svg");
            svg.setAttribute("aria-hidden", "true");
            const burst = document.createElementNS(ns, "path");
            burst.setAttribute(
                "d",
                "M12 1.5 14.5 8.2 21.5 5.5 18.8 12 21.5 18.5 14.5 15.8 12 22.5 9.5 15.8 2.5 18.5 5.2 12 2.5 5.5 9.5 8.2Z",
            );
            burst.setAttribute("class", "role-icon-godmode-burst");
            const spark = document.createElementNS(ns, "path");
            spark.setAttribute(
                "d",
                "m13.6 5.8-5 7h3.3l-1.5 5.4 5-7h-3.3z",
            );
            spark.setAttribute("class", "role-icon-godmode-spark");
            svg.append(burst, spark);
            icon.appendChild(svg);
        } else if (roleInfo.icon) {
            icon.classList.add(...roleInfo.icon.split(" "));
        }
        icon.setAttribute("aria-label", roleInfo.label);
        icon.title = roleInfo.label;
        icon.style.display = "inline-block";
    }
    function updateByoutube(state) {
        const container = $("byoutube_cont");
        const frame = $("byoutube_frame");
        const status = $("byoutube_status");
        if (!container || !frame || !status) return;

        const videoId =
            state && typeof state.videoId === "string"
                ? state.videoId
                : "";
        const validVideoId = /^[A-Za-z0-9_-]{11}$/.test(videoId)
            ? videoId
            : "";
        const playbackId =
            state && Number.isFinite(state.playbackId)
                ? String(state.playbackId)
                : validVideoId;

        if (!validVideoId) {
            frame.src = "about:blank";
            frame.dataset.videoId = "";
            container.style.display = "none";
            status.textContent = "";
            return;
        }

        if (
            frame.dataset.videoId !== validVideoId ||
            frame.dataset.playbackId !== playbackId
        ) {
            frame.src =
                "https://www.youtube.com/embed/" +
                validVideoId +
                "?autoplay=1&rel=0&cinemaPlayback=" +
                encodeURIComponent(playbackId);
            frame.dataset.videoId = validVideoId;
            frame.dataset.playbackId = playbackId;
        }
        status.textContent = state.locked ? "LOCKED" : "LIVE";
        container.style.display = "block";
    }

    function startLocalCinemaVideo() {
        const choices = cinemaVideos.filter(
            (videoId) => videoId !== cinemaCurrentVideoId,
        );
        const pool = choices.length ? choices : cinemaVideos;
        if (!pool.length) {
            cinemaCurrentVideoId = "";
            updateByoutube({ videoId: "" });
            return;
        }
        cinemaCurrentVideoId = pool[Math.floor(Math.random() * pool.length)];
        cinemaPlaybackId += 1;
        cinemaHistory.push({
            videoId: cinemaCurrentVideoId,
            startedAt: Date.now(),
        });
        cinemaHistory = cinemaHistory.slice(-cinemaHistoryLimit);
        saveCinemaHistory();
        updateByoutube({
            videoId: cinemaCurrentVideoId,
            locked: false,
            playbackId: cinemaPlaybackId,
        });
    }

    function updateCinemaVideos(videoIds) {
        cinemaVideos = Array.isArray(videoIds)
            ? [...new Set(
                  videoIds.filter(
                      (videoId) =>
                          typeof videoId === "string" &&
                          /^[A-Za-z0-9_-]{11}$/.test(videoId),
                  ),
              )]
            : [];
        if (!cinemaVideos.includes(cinemaCurrentVideoId)) {
            startLocalCinemaVideo();
        }
    }

    function showLocalCinemaTracker() {
        const current = cinemaCurrentVideoId
            ? `<a href="https://www.youtube.com/watch?v=${cinemaCurrentVideoId}" target="_blank" rel="noopener noreferrer">${cinemaCurrentVideoId}</a>`
            : "No video is playing.";
        const history = cinemaHistory
            .slice()
            .reverse()
            .map((entry) => {
                const playedAt = new Date(entry.startedAt).toLocaleString();
                return `<li><a href="https://www.youtube.com/watch?v=${entry.videoId}" target="_blank" rel="noopener noreferrer">${entry.videoId}</a> — ${playedAt}</li>`;
            });
        new msWindow(
            "CINEMA TRACKER",
            `<p><strong>Your current video:</strong> ${current}</p><p><strong>Your recent playback history:</strong></p>${history.length ? `<ol>${history.join("")}</ol>` : "<p>No playback history yet.</p>"}`,
        );
    }

    function renderPendingImages(entries) {
        const list = $("image_review_list");
        if (!list) return;
        list.replaceChildren();
        if (!Array.isArray(entries) || entries.length === 0) {
            list.textContent = "No images are waiting for review.";
            return;
        }
        entries.forEach((entry) => {
            const card = document.createElement("section");
            card.style.cssText = "border:1px solid #aaa;padding:10px;margin:8px 0;";
            const submitter = document.createElement("p");
            submitter.textContent = `Submitted by ${entry.dispname || "a user"}`;
            const preview = document.createElement("img");
            preview.src = entry.url;
            preview.alt = "Image awaiting moderation";
            preview.referrerPolicy = "no-referrer";
            preview.style.cssText = "display:block;max-width:100%;max-height:240px;margin:8px 0;";
            const approve = document.createElement("button");
            approve.className = "msBtn";
            approve.textContent = "Approve";
            approve.onclick = () => socket.emit("command", { command: "approveimage", param: entry.id });
            const reject = document.createElement("button");
            reject.className = "msBtn";
            reject.textContent = "Reject";
            reject.onclick = () => socket.emit("command", { command: "rejectimage", param: entry.id });
            card.append(submitter, preview, approve, reject);
            list.appendChild(card);
        });
    }
    function royalLogTime(timestamp) {
        const date = new Date(Number(timestamp));
        if (Number.isNaN(date.getTime())) return "--:--";
        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    }
    function appendRoyalLogEntry(entry) {
        const body = $("royal_log_body");
        if (!body || !entry || typeof entry !== "object") return;
        const empty = body.querySelector(".royal-log-empty");
        if (empty) empty.remove();

        const line = document.createElement("div");
        line.className = "royal-log-entry";
        const actor = document.createElement("strong");
        actor.textContent = entry.actor || "Unknown";
        const role = entry.actorRole ? " (" + entry.actorRole + ")" : "";
        const target = entry.target
            ? " " +
              entry.target +
              (entry.targetRole ? " → " + entry.targetRole : "")
            : "";
        line.textContent =
            "[" +
            royalLogTime(entry.timestamp) +
            "] " +
            actor.textContent +
            role +
            " " +
            (entry.action || "updated roles") +
            target;
        body.appendChild(line);
        body.scrollTop = body.scrollHeight;
    }
    function renderRoyalLog(entries) {
        const body = $("royal_log_body");
        if (!body) return;
        body.innerHTML = "";
        if (!Array.isArray(entries) || entries.length === 0) {
            const empty = document.createElement("div");
            empty.className = "royal-log-empty";
            empty.textContent = "No royal activity yet.";
            body.appendChild(empty);
            return;
        }
        entries.forEach(appendRoyalLogEntry);
    }
    function requestBrowserNotifications() {
        if (
            typeof window.Notification === "undefined" ||
            Notification.permission !== "default"
        )
            return;
        Notification.requestPermission().catch(() => {});
    }
    function notificationText(value) {
        const container = document.createElement("div");
        container.innerHTML = String(value || "");
        return (container.textContent || container.innerText || "")
            .replace(/\s+/g, " ")
            .trim();
    }
    function sendBrowserNotification(title, options) {
        if (
            typeof window.Notification === "undefined" ||
            Notification.permission !== "granted"
        )
            return;
        try {
            const notification = new Notification(title, {
                ...options,
                icon: "/favicon.png",
            });
            notification.onclick = () => {
                window.focus();
                notification.close();
            };
        } catch {
            // Some browsers expose Notification but block construction.
        }
    }
    setInterval(() => {
        Object.keys(agents).forEach((a) => {
            agents[a].pub.joined++;
        });
    }, 60000);
    const settings = parseCookie(document.cookie);
    if (
        typeof settings.roleToken !== "string" ||
        settings.roleToken.length < 16
    ) {
        settings.roleToken =
            window.crypto && typeof window.crypto.randomUUID === "function"
                ? window.crypto.randomUUID()
                : Math.random().toString(36).slice(2) +
                  Math.random().toString(36).slice(2);
        document.cookie = compileCookie(settings);
    }
    let useredit = {
        name: "",
        id: "",
        newname: "",
        newcolor: "",
        newhats: "",
    };
    /*
    let mouseevents = {
        mousemove: "mousemove",
        mousedown: "mousedown",
        mouseup: "mouseup"
    }
    if(mobile) mouseevents = {mousemove: "touchmove", mousedown: "touchstart", mouseup: "touchend"}
    */

    //The TTS library has a bug that may cause failure to stop current audio when new audio is made.
    //It was "fixed" by making all instances of TTS global and assigned a bonzi ID.
    window.tts = {};

    //Type of each color
    const types = {
        peedy: "peedy",
        maxalert: "maxalert",
        clippy: "clippy",
    };
    const colors = [
        "gold",
        "purple",
        "blessed",
        "yellow",
        "diamond",
        "red",
        "blue",
        "green",
        "pink",
        "brown",
        "orange",
        "black",
        "cyan",
        "white",
        "king",
        "pope",
        "zeroeightpope",
        "plchldclr",
        "brainrotted",
        "peedy",
        "maxalert",
        "clippy",
        "troll",
    ];

    //Set up stylesheets
    const sheets = {
        bonzi: {
            spritew: 200,
            spriteh: 160,
            w: 3400,
            h: 3360,
            toppad: 0,
            anims: {
                idle: 0,
                enter: [277, 302, "idle", 0.25],
                leave: [16, 39, 40, 0.25],
                grin_fwd: {
                    frames: range(182, 189).concat([184]),
                    next: "grin_back",
                    speed: 0.25,
                },
                grin_back: { frames: [183, 182], next: "idle", speed: 0.25 },
                shrug_fwd: [40, 50, "shrug_idle", 0.25],
                shrug_idle: [50],
                shrug_back: {
                    frames: range(40, 50).reverse(),
                    speed: 0.25,
                    next: "idle",
                },
                laugh_fwd: [361, 363, "laugh_idle", 0.25],
                laugh_idle: 364,
                backflip: [331, 343, "idle", 0.25],
                swag_fwd: [108, 125, "swag_idle", 0.25],
                swag_idle: 125,
                swag_back: {
                    frames: range(108, 125).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                earth_fwd: [51, 56, "earth_idle", 0.25],
                earth_idle: [57, 80, "earth_idle", 0.25],
                earth_back: {
                    frames: range(51, 58).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                clap_fwd: {
                    frames: [0, 10, 11, 12, 13, 14, 15, 13, 14, 15],
                    next: "clap_back",
                    speed: 0.25,
                },
                clap_back: {
                    frames: [13, 14, 15, 13, 14, 15, 12, 11, 10],
                    next: "idle",
                    speed: 0.25,
                },
                beat_fwd: {
                    frames: [
                        0, 101, 102, 103, 104, 105, 106, 107, 104, 105, 106,
                        107,
                    ],
                    next: "beat_back",
                    speed: 0.25,
                },
                beat_back: {
                    frames: [
                        104, 105, 106, 107, 104, 105, 106, 107, 103, 102, 101,
                    ],
                    next: "idle",
                    speed: 0.25,
                },
                think_fwd: {
                    frames: range(242, 247).concat([247, 247, 247, 247]),
                    next: "think_back",
                    speed: 0.25,
                },
                think_back: {
                    frames: range(242, 247).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                bow_fwd: [224, 231, "bow_idle", 0.25],
                bow_idle: 232,
                bow_back: {
                    frames: range(224, 232).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                praise_fwd: [159, 163, "praise_idle", 0.25],
                praise_idle: 164,
                praise_back: {
                    frames: range(159, 164).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
            },
        },
        maxalert: {
            spritew: 160,
            spriteh: 128,
            w: 4000,
            h: 4095,
            toppad: 12,
            anims: {
                idle: 0,
                enter: [659, 681, "idle", 0.25],
                leave: [23, 47, 47, 0.25],
                bow_fwd: [625, 632, "bow_idle", 0.25],
                bow_idle: 632,
                bow_back: {
                    frames: range(625, 632).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                shrug_fwd: [644, 650, "shrug_idle", 0.25],
                shrug_idle: 650,
                shrug_back: {
                    frames: range(644, 650).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                grin_fwd: [753, 763, "grin_back", 0.25],
                grin_back: {
                    frames: range(753, 763).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                clap_fwd: {
                    frames: range(322, 331),
                    next: "clap_back",
                    speed: 0.25,
                },
                clap_back: {
                    frames: range(322, 331).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                praise_fwd: [682, 686, "praise_idle", 0.25],
                praise_idle: 687,
                praise_back: {
                        frames: range(682, 687).reverse(),
                        next: "idle",
                        speed: 0.25,
                },
            },
        },
        //TODO: ADD PEEDY AND CLIPPY ANIMATIONS
        peedy: {
            spritew: 160,
            spriteh: 128,
            w: 4000,
            h: 4095,
            toppad: 12,
            anims: {
                idle: 0,
                enter: [659, 681, "idle", 0.25],
                leave: [23, 47, 47, 0.25],
                swag_fwd: [334, 347, "swag_idle", 0.25],
                swag_idle: 348,
                swag_back: {
                    frames: range(334, 347).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                bow_fwd: [625, 632, "bow_idle", 0.25],
                bow_idle: 632,
                bow_back: {
                    frames: range(625, 632).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                earth_fwd: [418, 429, "earth_idle", 0.25],
                earth_idle: [429],
                earth_back: {
                    frames: range(418, 429).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                shrug_fwd: [644, 649, "shrug_idle", 0.25],
                shrug_idle: 649,
                shrug_back: {
                    frames: range(644, 649).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                grin_fwd: [753, 763, "grin_back", 0.25],
                grin_back: {
                    frames: range(753, 763).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                clap_fwd: {
                    frames: range(322, 331),
                    next: "clap_back",
                    speed: 0.25,
                },
                clap_back: {
                    frames: range(322, 331).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
            },
        },
        clippy: {
            spritew: 124,
            spriteh: 93,
            w: 3348,
            h: 3162,
            toppad: 40,
            anims: {
                idle: 0,
                enter: [410, 416, "idle", 0.25],
                leave: { frames: [0].concat(range(364, 411)), speed: 0.25 },
                shrug_fwd: [199, 210, "shrug_idle", 0.25],
                shrug_idle: 210,
                shrug_back: {
                    frames: range(199, 210).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
                bow_fwd: [1, 11, "bow_idle", 0.25],
                bow_idle: 11,
                bow_back: {
                    frames: range(1, 11).reverse(),
                    next: "idle",
                    speed: 0.25,
                },
            },
        },
    };

    const spritesheets = {};
    colors.forEach((color) => {
        if (types[color] != undefined) {
            let sheet = sheets[types[color]];
            spritesheets[color] = new createjs.SpriteSheet({
                images: ["./img/agents/" + color + ".png"],
                frames: { width: sheet.spritew, height: sheet.spriteh },
                animations: sheet.anims,
            });
        } else {
            spritesheets[color] = new createjs.SpriteSheet({
                images: ["./img/agents/" + color + ".png"],
                frames: { width: 200, height: 160 },
                animations: sheets.bonzi.anims,
            });
        }
    });

    //Client side commands
    const clientcommands = {
        settings: () => {
            new msWindow(
                "Settings",
                `
                <datalist id="themes">
                    <option value="5270">
                    <option value="5112">
                    <option value="5259">
                    <option value="5060">
                    <option value="dceglass">
                    <option value="dcemetal">
                </datalist>
  
                <table>
                <tr>
                <td class="side">
                <img src="./img/assets/bonzipc3.png">
                </td>
                <td>
                <span class="win_text">
                <table style="margin-left: 10px;">
                <tr><td>Name:</td><td><input id="autojoin_name" placeholder="name" value="${settings.name}"></td></tr>
                <tr><td>Color:</td><td><input id="color_name" value='${settings.color}'></td></tr>
                <tr><td>Background (URL):</td><td><input id='bgName' value='${settings.bg}'></td></tr>
                <tr><td>Theme (URL):</td><td><input id="theme_name" placeholder="theme URL or name" list="themes" value="5112"></td></tr>
                <tr><td>Disable Crosscolors:</td><td><input type="checkbox" id="disCC" ${settings.disableCCs ? "Checked" : ""}></td></tr>
                <tr><td>Enable Autojoin:</td><td><input type="checkbox" id="autojoin" ${settings.autojoin ? "Checked" : ""}></td></tr>
                <tr><td>Join/leave sounds:</td><td><input type="checkbox" id="joinLeaveSounds" ${settings.joinLeaveSounds !== false ? "Checked" : ""}></td></tr>
                </table>
                <input type="submit" style="display:none;">
                </span>
                </td>
                </tr>
                </table>
                `,
                undefined,
                undefined,
                undefined,
                undefined,
                [
                    {
                        name: "ACCEPT",
                        callback: () => {
                            changeSettings(
                                $("disCC").checked,
                                $("bgName").value,
                                $("autojoin").checked,
                                $("autojoin_name").value,
                                $("theme_name").value,
                                $("color_name").value,
                                $("joinLeaveSounds").checked,
                            );
                            location.reload();
                        },
                    },
                    { name: "CANCEL" },
                ],
            );
        },
        applets: (applete) => {
            new msWindow(
                "Applets",
                `  
                  <h1>BonziWORLD Applets</h1>
                  <div id="appletsview">
                      <div class="applets_item">
                        <img src="/img/assets/radio.png" width="100" height="100"/>
                        <button id="jukebox" class="msBtn"style="max-height:60px;max-width:100px;">Open Jukebox</button>
                      </div>
                      <div class="applets_item">
                        <img src="/img/assets/notepad.png" width="50" height="auto"/>
                        <button id="notepad" class="msBtn"style="max-height:60px;max-width:100px;">Open Notepad</button>
                      </div>
                      <div class="applets_item">
                        <img src="/img/assets/applets.png" width="70" height="70"/>
                        <button id="goToRoom" class="msBtn" style="max-height:60px;max-width:100px;">Go to Room</button>
                      </div>
                       ${level >= 1 ? `<div class="applets_item">
                        <img src="/img/assets/applets.png" width="70" height="70"/>
                        <button id="pollcreator" class="msBtn" style="max-height:60px;max-width:100px;">Poll Creator</button>
                      </div>` : ""}
                       ${(level >= 4 || isJanitor) ? `<div class="applets_item">
                        <img src="/img/assets/applets.png" width="70" height="70"/>
                        <button id="reviewimages" class="msBtn" style="max-height:60px;max-width:100px;">Review Images</button>
                       </div>` : ""}
                  </div>
`,
                undefined,
                undefined,
                undefined,
                undefined,
                [{ name: "Close" }],
            );

            setTimeout(() => {
                ["jukebox", "notepad", "goToRoom"].forEach((applet) => {
                    $(applet).onclick = () => {
                        clientcommands[
                            applet === "goToRoom"
                                ? "applets_gotoroom"
                                : "applets_" + applet
                        ]();
                    };
                });
                const reviewButton = $("reviewimages");
                if (reviewButton)
                    reviewButton.onclick = () =>
                        clientcommands.applets_reviewimages();
                const pollButton = $("pollcreator");
                if (pollButton)
                    pollButton.onclick = () => clientcommands.applets_pollcreator();
            }, 1100);
        },
        applets_pollcreator: () => {
            if (level < 1 || $("poll_question")) return;
            const pollCreator = new msWindow(
                "Advanced Poll Creator",
                `<div style="width:min(560px,76vw);padding:8px;">
                    <label for="poll_question"><b>Question</b></label>
                    <input id="poll_question" maxlength="120" placeholder="What should the room decide?" style="display:block;width:96%;margin:6px 0 14px;">
                    <b>Answer options</b>
                    <div id="poll_options" style="display:grid;gap:6px;margin:6px 0;"></div>
                    <button id="poll_add_option" class="msBtn" type="button">Add option</button>
                    <label for="poll_duration" style="display:block;margin-top:14px;"><b>Poll duration</b></label>
                    <select id="poll_duration">
                        <option value="0">No time limit</option>
                        <option value="1">1 minute</option>
                        <option value="5" selected>5 minutes</option>
                        <option value="10">10 minutes</option>
                        <option value="30">30 minutes</option>
                        <option value="60">60 minutes</option>
                    </select>
                    <p>Voters may change their choice until the poll closes. Results update live.</p>
                    <button id="poll_create" class="msBtn" type="button">Create poll</button>
                    <button id="poll_end" class="msBtn" type="button">End active poll</button>
                    <span id="poll_creator_status" role="status"></span>
                 </div>`,
                undefined,
                undefined,
                undefined,
                undefined,
                [{ name: "Close" }],
            );
            const optionsContainer = $("poll_options");
            const addPollOption = (value = "") => {
                const row = document.createElement("div");
                row.style.cssText = "display:flex;gap:6px;";
                row.innerHTML = `<input class="poll-option-input" maxlength="80" placeholder="Answer option" style="flex:1;"><button class="msBtn" type="button" aria-label="Remove option">Remove</button>`;
                row.querySelector("input").value = value;
                row.querySelector("button").onclick = () => {
                    if (optionsContainer.children.length > 2) row.remove();
                };
                optionsContainer.appendChild(row);
            };
            addPollOption();
            addPollOption();
            $("poll_add_option").onclick = () => {
                if (optionsContainer.children.length < 6) addPollOption();
            };
            $("poll_create").onclick = () => {
                const title = $("poll_question").value.trim();
                const options = Array.from(
                    optionsContainer.querySelectorAll("input"),
                ).map((input) => input.value.trim()).filter(Boolean);
                if (title.length < 3 || options.length < 2) {
                    $("poll_creator_status").textContent =
                        "Enter a question and at least two options.";
                    return;
                }
                socket.emit("command", {
                    command: "poll",
                    param: JSON.stringify({
                        title,
                        options,
                        durationMinutes: Number($("poll_duration").value),
                    }),
                });
                pollCreator.kill();
            };
            $("poll_end").onclick = () =>
                socket.emit("command", { command: "endpoll", param: "" });
        },
        applets_gotoroom: () => {
            if ($("room_destination")) return;
            new msWindow(
                "Go to Room",
                `<p>Enter a room ID to move there. Auto-join will be preserved.</p>
                 <label for="room_destination">Room ID:</label>
                 <input id="room_destination" maxlength="64" autocomplete="off">`,
                undefined,
                undefined,
                undefined,
                undefined,
                [
                    {
                        name: "GO",
                        callback: () =>
                            navigateToRoom($("room_destination").value, true),
                    },
                    { name: "CANCEL" },
                ],
            );
            $("room_destination").value = room;
            $("room_destination").focus();
        },
        applets_roombrowser: () => {
            if ($("room_browser_list")) {
                socket.emit("room_browser_request");
                return;
            }
            roomBrowserWindow = new msWindow(
                "Room Browser",
                `<style>
                    #avalon-room-browser {
                        width: min(620px, 78vw);
                        padding: 18px;
                        color: #164b62;
                        border: 1px solid rgba(255,255,255,.95);
                        border-radius: 18px;
                        background:
                            radial-gradient(ellipse at 92% 4%, rgba(255,255,255,.82), transparent 26%),
                            linear-gradient(145deg, #effcff 0%, #b8edf4 48%, #8fd5e5 100%);
                        box-shadow: inset 0 1px 0 #fff, 0 12px 28px rgba(17,86,120,.28);
                        font-family: "Segoe UI", Tahoma, sans-serif;
                    }
                    #avalon-room-browser .aero-header {
                        display: flex;
                        align-items: center;
                        gap: 12px;
                        padding: 4px 4px 14px;
                    }
                    #avalon-room-browser .aero-orb {
                        width: 34px;
                        height: 34px;
                        flex: 0 0 34px;
                        border: 1px solid rgba(255,255,255,.95);
                        border-radius: 50%;
                        background: radial-gradient(circle at 32% 25%, #fff 0%, #d8ffff 18%, #66d7e8 55%, #248eb8 100%);
                        box-shadow: 0 3px 9px rgba(16,102,147,.35), inset 0 1px 2px #fff;
                    }
                    #avalon-room-browser .aero-title {
                        margin: 0;
                        color: #15516d;
                        font: 600 20px "Segoe UI", Tahoma, sans-serif;
                        text-shadow: 0 1px #fff;
                    }
                    #avalon-room-browser .aero-subtitle {
                        margin-top: 2px;
                        color: #39758a;
                        font-size: 12px;
                    }
                    #avalon-room-browser .aero-toolbar {
                        display: flex;
                        gap: 8px;
                        margin: 0 0 10px;
                    }
                    #avalon-room-browser input {
                        box-sizing: border-box;
                        min-width: 0;
                        flex: 1;
                        padding: 9px 12px;
                        color: #174e64;
                        border: 1px solid rgba(66,145,174,.48);
                        border-radius: 13px;
                        background: rgba(255,255,255,.78);
                        box-shadow: inset 0 2px 4px rgba(41,114,139,.12), 0 1px rgba(255,255,255,.9);
                        font: 13px "Segoe UI", Tahoma, sans-serif;
                    }
                    #avalon-room-browser .aero-refresh,
                    #avalon-room-browser .aero-join {
                        padding: 8px 13px;
                        color: #11445d;
                        border: 1px solid rgba(255,255,255,.95);
                        border-radius: 13px;
                        background: linear-gradient(#faffff, #9ce8ee 45%, #63c4d9);
                        box-shadow: inset 0 1px #fff, 0 2px 5px rgba(21,96,128,.2);
                        font: 600 12px "Segoe UI", Tahoma, sans-serif;
                        cursor: pointer;
                    }
                    #avalon-room-browser .aero-refresh:hover,
                    #avalon-room-browser .aero-join:hover { filter: brightness(1.06); }
                    #avalon-room-browser .aero-favorite {
                        flex: 0 0 32px;
                        width: 32px;
                        height: 32px;
                        color: #af7900;
                        border: 1px solid rgba(255,255,255,.9);
                        border-radius: 50%;
                        background: linear-gradient(#fff, #d7f7f5);
                        font-size: 19px;
                        line-height: 1;
                        cursor: pointer;
                    }
                    #avalon-room-browser .aero-favorite[aria-pressed="true"] {
                        color: #d48b00;
                        background: linear-gradient(#fff7c2, #f6d66f);
                    }
                    #avalon-room-browser .aero-status {
                        margin: 2px 3px 8px;
                        color: #347085;
                        font-size: 12px;
                    }
                    #avalon-room-browser .aero-list {
                        display: grid;
                        gap: 7px;
                        max-height: 300px;
                        overflow: auto;
                        padding: 2px 4px 2px 2px;
                    }
                    #avalon-room-browser .aero-room {
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        padding: 9px 10px;
                        border: 1px solid rgba(255,255,255,.88);
                        border-radius: 13px;
                        background: linear-gradient(110deg, rgba(255,255,255,.76), rgba(230,255,255,.57));
                        box-shadow: 0 2px 7px rgba(28,100,129,.12), inset 0 1px #fff;
                    }
                    #avalon-room-browser .aero-room-name {
                        min-width: 0;
                        flex: 1;
                        overflow: hidden;
                        color: #1a5871;
                        font-weight: 600;
                        text-overflow: ellipsis;
                        white-space: nowrap;
                    }
                    #avalon-room-browser .aero-count {
                        padding: 4px 8px;
                        color: #28677d;
                        border: 1px solid rgba(255,255,255,.9);
                        border-radius: 12px;
                        background: rgba(203,248,246,.8);
                        font-size: 11px;
                        white-space: nowrap;
                    }
                    #avalon-room-browser .aero-join:disabled {
                        opacity: .56;
                        cursor: default;
                    }
                    #avalon-room-browser .aero-empty {
                        padding: 22px 12px;
                        color: #39758a;
                        text-align: center;
                        border: 1px dashed rgba(64,142,167,.5);
                        border-radius: 13px;
                        background: rgba(255,255,255,.38);
                    }
                    @media (max-width: 520px) {
                        #avalon-room-browser { width: 78vw; padding: 12px; }
                        #avalon-room-browser .aero-room { gap: 6px; padding: 8px; }
                    }
                    #avalon-room-browser {
                        box-sizing: border-box;
                        width: min(720px, 78vw);
                        max-height: min(68vh, 680px);
                        overflow: auto;
                        padding: 22px 24px 18px;
                        color: #291d34;
                        border: 1px solid #ded6df;
                        border-radius: 10px;
                        background: #f4f0e9;
                        box-shadow: 0 18px 38px rgba(34, 20, 48, .18);
                        font-family: "Segoe UI", Tahoma, sans-serif;
                    }
                    #avalon-room-browser::before {
                        display: block;
                        height: 4px;
                        margin: -22px -24px 20px;
                        background: linear-gradient(90deg, #c3a6f5, #9975d3 48%, #e58c78);
                        content: "";
                    }
                    #avalon-room-browser .aero-header {
                        display: flex;
                        align-items: flex-start;
                        justify-content: space-between;
                        gap: 20px;
                        padding: 0;
                        margin-bottom: 20px;
                    }
                    #avalon-room-browser .aero-eyebrow {
                        margin: 0 0 7px;
                        color: #75647f;
                        font-size: 10px;
                        font-weight: 700;
                        letter-spacing: .18em;
                        text-transform: uppercase;
                    }
                    #avalon-room-browser .aero-title {
                        margin: 0;
                        color: #281b35;
                        font: 650 26px/1.12 "Segoe UI", Tahoma, sans-serif;
                        letter-spacing: -.035em;
                        text-shadow: none;
                    }
                    #avalon-room-browser .aero-subtitle {
                        margin-top: 6px;
                        color: #766e7c;
                        font-size: 12px;
                        line-height: 1.5;
                    }
                    #avalon-room-browser .aero-live {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        padding: 8px 10px;
                        color: #5c4b65;
                        border: 1px solid #dfd7e2;
                        border-radius: 6px;
                        background: #fbf8f4;
                        font-size: 11px;
                        font-weight: 600;
                        white-space: nowrap;
                    }
                    #avalon-room-browser .aero-live-dot {
                        width: 7px;
                        height: 7px;
                        border-radius: 50%;
                        background: #65a982;
                        box-shadow: 0 0 0 3px rgba(101, 169, 130, .13);
                    }
                    #avalon-room-browser .aero-toolbar {
                        display: flex;
                        align-items: center;
                        gap: 9px;
                        margin: 0 0 14px;
                    }
                    #avalon-room-browser .aero-search {
                        position: relative;
                        flex: 1;
                        min-width: 0;
                    }
                    #avalon-room-browser .aero-search-mark {
                        position: absolute;
                        top: 50%;
                        left: 12px;
                        color: #85778b;
                        font-size: 15px;
                        transform: translateY(-50%);
                        pointer-events: none;
                    }
                    #avalon-room-browser input {
                        box-sizing: border-box;
                        width: 100%;
                        min-width: 0;
                        height: 40px;
                        padding: 0 13px 0 34px;
                        color: #291d34;
                        border: 1px solid #d8d0dc;
                        border-radius: 6px;
                        outline: none;
                        background: #fffdfa;
                        box-shadow: none;
                        font: 13px "Segoe UI", Tahoma, sans-serif;
                        transition: border-color .18s, box-shadow .18s;
                    }
                    #avalon-room-browser input::placeholder { color: #9a909d; }
                    #avalon-room-browser input:focus {
                        border-color: #8e6aba;
                        box-shadow: 0 0 0 3px rgba(142, 106, 186, .16);
                    }
                    #avalon-room-browser .aero-refresh {
                        min-height: 40px;
                        padding: 0 13px;
                        color: #52425d;
                        border: 1px solid #d8d0dc;
                        border-radius: 6px;
                        background: #fbf8f4;
                        box-shadow: none;
                        font: 600 12px "Segoe UI", Tahoma, sans-serif;
                        cursor: pointer;
                        transition: background .18s, border-color .18s, transform .18s;
                    }
                    #avalon-room-browser .aero-refresh:hover {
                        border-color: #aa96bd;
                        background: #f7f1f9;
                        filter: none;
                    }
                    #avalon-room-browser .aero-refresh:active { transform: translateY(1px); }
                    #avalon-room-browser .aero-refresh[aria-pressed="true"] {
                        color: #563978;
                        border-color: #76539d;
                        background: #efe6f5;
                    }
                    #avalon-room-browser .aero-refresh-primary {
                        color: #fff;
                        border-color: #48325e;
                        background: #48325e;
                    }
                    #avalon-room-browser .aero-refresh-primary:hover {
                        border-color: #5a4074;
                        background: #5a4074;
                    }
                    #avalon-room-browser .aero-summary {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 12px;
                        padding: 0 2px 9px;
                    }
                    #avalon-room-browser .aero-status {
                        margin: 0;
                        color: #7a7180;
                        font-size: 11px;
                    }
                    #avalon-room-browser .aero-sort {
                        color: #7a7180;
                        font-size: 10px;
                    }
                    #avalon-room-browser .aero-list {
                        display: grid;
                        gap: 0;
                        max-height: 300px;
                        overflow: auto;
                        padding: 0;
                        border: 1px solid #ded6df;
                        border-radius: 8px;
                        background: #fcfaf7;
                    }
                    #avalon-room-browser .aero-room {
                        display: grid;
                        grid-template-columns: minmax(0, 1fr) auto auto auto;
                        align-items: center;
                        gap: 14px;
                        padding: 11px 14px;
                        border: 0;
                        border-bottom: 1px solid #e9e3e9;
                        border-radius: 0;
                        background: transparent;
                        box-shadow: none;
                        transition: background .16s;
                    }
                    #avalon-room-browser .aero-room:last-child { border-bottom: 0; }
                    #avalon-room-browser .aero-room:hover { background: #f5eff7; }
                    #avalon-room-browser .aero-room.is-current { background: #f0e9f4; }
                    #avalon-room-browser .aero-name-wrap { min-width: 0; }
                    #avalon-room-browser .aero-room-name {
                        overflow: hidden;
                        color: #30223b;
                        font-size: 13px;
                        font-weight: 650;
                        text-overflow: ellipsis;
                        white-space: nowrap;
                    }
                    #avalon-room-browser .aero-room-meta {
                        margin-top: 3px;
                        color: #867d8a;
                        font-size: 10px;
                    }
                    #avalon-room-browser .aero-current-tag {
                        display: inline-block;
                        margin-left: 8px;
                        padding: 2px 6px;
                        color: #5d4571;
                        border-radius: 3px;
                        background: #dfd2e8;
                        font-size: 9px;
                        font-weight: 700;
                        letter-spacing: .04em;
                        text-transform: uppercase;
                        vertical-align: 1px;
                    }
                    #avalon-room-browser .aero-count {
                        min-width: 56px;
                        padding: 0;
                        color: #615469;
                        border: 0;
                        border-radius: 0;
                        background: transparent;
                        font-size: 11px;
                        text-align: right;
                    }
                    #avalon-room-browser .aero-favorite {
                        width: 30px;
                        height: 30px;
                        flex: 0 0 30px;
                        color: #a095a8;
                        border: 0;
                        border-radius: 5px;
                        background: transparent;
                        font-size: 18px;
                        cursor: pointer;
                        transition: color .16s, background .16s;
                    }
                    #avalon-room-browser .aero-favorite:hover,
                    #avalon-room-browser .aero-favorite[aria-pressed="true"] {
                        color: #7d5a9d;
                        background: #efe6f5;
                    }
                    #avalon-room-browser .aero-join {
                        min-width: 74px;
                        min-height: 32px;
                        padding: 0 10px;
                        color: #59436a;
                        border: 1px solid #cbbbd5;
                        border-radius: 5px;
                        background: #fff;
                        box-shadow: none;
                        font: 600 11px "Segoe UI", Tahoma, sans-serif;
                        cursor: pointer;
                        transition: all .18s;
                    }
                    #avalon-room-browser .aero-join:hover:not(:disabled) {
                        color: #fff;
                        border-color: #76539d;
                        background: #76539d;
                        filter: none;
                    }
                    #avalon-room-browser .aero-join:disabled {
                        color: #7b6d83;
                        border-color: transparent;
                        background: transparent;
                        opacity: 1;
                        cursor: default;
                    }
                    #avalon-room-browser .aero-empty {
                        padding: 30px 20px;
                        color: #766d7a;
                        border: 0;
                        border-radius: 0;
                        background: transparent;
                        font-size: 13px;
                        text-align: center;
                    }
                    #avalon-room-browser .aero-footer {
                        display: flex;
                        justify-content: space-between;
                        gap: 12px;
                        margin-top: 12px;
                        color: #8c828d;
                        font-size: 10px;
                    }
                    #avalon-room-browser button:focus-visible {
                        outline: 2px solid #76539d;
                        outline-offset: 2px;
                    }
                    @media (max-width: 560px) {
                        #avalon-room-browser { width: 78vw; padding: 18px 14px 14px; }
                        #avalon-room-browser::before { margin: -18px -14px 16px; }
                        #avalon-room-browser .aero-title { font-size: 23px; }
                        #avalon-room-browser .aero-room {
                            grid-template-columns: minmax(0, 1fr) auto auto;
                            gap: 7px;
                            padding: 10px;
                        }
                        #avalon-room-browser .aero-count { grid-column: 2; grid-row: 1; }
                        #avalon-room-browser .aero-favorite { grid-column: 2; grid-row: 2; }
                        #avalon-room-browser .aero-join { grid-column: 3; grid-row: 1 / span 2; }
                    }
                    @media (prefers-reduced-motion: reduce) {
                        #avalon-room-browser *,
                        #avalon-room-browser *::before,
                        #avalon-room-browser *::after { transition: none !important; }
                    }
                 </style>
                 <section id="avalon-room-browser">
                    <header class="aero-header">
                        <div>
                            <p class="aero-eyebrow">Avalon · Public directory</p>
                            <h2 class="aero-title">Find your room.</h2>
                            <div class="aero-subtitle">A live look at the conversations happening now.</div>
                        </div>
                        <div class="aero-live"><span class="aero-live-dot" aria-hidden="true"></span>Live rooms</div>
                    </header>
                    <div class="aero-toolbar">
                        <label class="aero-search">
                            <span class="aero-search-mark" aria-hidden="true">⌕</span>
                            <input id="room_browser_filter" type="search" placeholder="Search by room name" aria-label="Search rooms">
                        </label>
                        <button id="room_browser_favorites" class="aero-refresh" type="button" aria-pressed="false">Saved</button>
                        <button id="room_browser_refresh" class="aero-refresh aero-refresh-primary" type="button">Refresh</button>
                    </div>
                    <div class="aero-summary">
                        <div id="room_browser_status" class="aero-status" role="status">Loading active public rooms…</div>
                        <div class="aero-sort">Saved first · then people online</div>
                    </div>
                    <div id="room_browser_list" class="aero-list" aria-live="polite"></div>
                    <footer class="aero-footer">
                        <span>Saved rooms stay on this device.</span>
                        <span>Choose Join to enter a room.</span>
                    </footer>
                 </section>`,
                undefined,
                undefined,
                undefined,
                undefined,
                [{ name: "Close" }],
            );
            $("room_browser_filter").addEventListener("input", renderRoomBrowser);
            $("room_browser_favorites").onclick = (event) => {
                showFavoriteRoomsOnly = !showFavoriteRoomsOnly;
                event.currentTarget.setAttribute(
                    "aria-pressed",
                    String(showFavoriteRoomsOnly),
                );
                event.currentTarget.textContent = showFavoriteRoomsOnly
                    ? "All rooms"
                    : "Saved";
                renderRoomBrowser();
            };
            $("room_browser_refresh").onclick = () => {
                $("room_browser_status").textContent = "Refreshing rooms…";
                socket.emit("room_browser_request");
            };
            socket.emit("room_browser_request");
        },
        applets_reviewimages: () => {
            if (!isJanitor && level < 4) return;
            new msWindow(
                "Review Images",
                `<div style="max-width:620px;max-height:65vh;overflow:auto;">
                    <p>Images stay hidden from the room until approved.</p>
                    <div id="image_review_list">Loading pending images…</div>
                 </div>`,
                undefined,
                undefined,
                undefined,
                undefined,
                [{ name: "Close" }],
            );
            socket.emit("command", { command: "reviewimages", param: "" });
        },
        applets_jukebox: () => {
            if (
                document.body.innerHTML.includes(
                    "Use a custom URL that links to a<br>",
                )
            )
                return;
            new msWindow(
                "Jukebox",
                `
                <div style="display:flex;flex-direction:row;">
                    <img src="/img/assets/radio.png" width="100" height="100"/>
                <div>
              <p>
              Use a custom URL that links to a<br> 
              .MP3 file. <br>
              (example: https://website.com/music.mp3)
              </p>
              <div style="display:flex;flex-direction:row;">
                  Custom URL:&nbsp;<input type="text" id="track_custom" placeholder="Custom Music URL..."/>
                  <button class="msBtn" style="width:70" id="playtoggle" onclick="var musik=document.getElementById('track_custom').value;if(musik===undefined||musik==''){alert('You did not enter a custom music URL.'); return;}else{var audio=new Audio(musik);audio.play();}document.getElementById('playtoggle').innerText='Pause';var a=this.onclick;this.onclick=()=>{audio.pause();this.onclick=a;document.getElementById('playtoggle').innerText='Play'};audio.onended=()=>{document.getElementById('playtoggle').innerText='Play'}">Play</button>
              </div>
              </div>
              `,
                undefined,
                undefined,
                undefined,
                undefined,
                [{ name: "Close" }],
            );
        },
        applets_notepad: () => {
            if (
                $("content").innerHTML.includes(
                    `<textarea style="width:400px;height:300px;font-family:Tahoma;`,
                )
            )
                return;
            new msWindow(
                "Notepad",
                `
            <textarea style="width:400px;height:300px;font-family:Tahoma;" id="notepadcont"></textarea><br>
            <button class="msBtn" id="notepadcopy">Copy Text</button><br>
            <button class="msBtn" id="notepadpaste">Paste Text</button><br>
            <hr>
            <button class="msBtn" id="notepadrun">Run As Javascript</button>
            `,
                undefined,
                undefined,
                undefined,
                undefined,
                [{ name: "Close" }],
            );
            setTimeout(() => {
                $("notepadcopy").onclick = () => {
                    if (
                        $("notepadcont").selectionStart ===
                        $("notepadcont").selectionEnd
                    ) {
                        alert(
                            "No text selected. Hold and drag to select text.",
                        );
                        return;
                    } else {
                        clipboard(
                            $("notepadcont").value.substring(
                                $("notepadcont").selectionStart,
                                $("notepadcont").selectionEnd,
                            ),
                        );
                    }
                };
                $("notepadpaste").onclick = () => {
                    getClipboard().then((clipcont) => {
                        var result =
                            $("notepadcont").value.substring(
                                0,
                                $("notepadcont").selectionStart,
                            ) +
                            clipcont +
                            $("notepadcont").value.substring(
                                $("notepadcont").selectionStart,
                                $("notepadcont").value.length,
                            );
                        $("notepadcont").value = result;
                    });
                };
                $("notepadrun").onclick = () => {
                    var a = "no";
                    if (jsnotified == false) {
                        a = prompt(
                            "Are you sure you want to do this? Running as javascript may cause damage to the page, and will cause errors if your text is not javascript. Running scripts from others can also lead to trouble, and is not reccomended unless you know it is not malicious. Type yes to continue or no if you do not want to continue:",
                        );
                        a = a.toLowerCase();
                        if (a == "yes") jsnotified = true;
                    }
                    if (jsnotified == true) {
                        try {
                            eval($("notepadcont").value);
                        } catch (e) {
                            alert(e);
                        }
                    }
                };
            }, 1100);
        },
    };

    function pushlog(text) {
        var toscroll =
            $("log_body").scrollHeight - $("log_body").scrollTop < 605;
        $("log_body").insertAdjacentHTML("beforeend", "<p>" + text + "</p>");
        if (toscroll) $("log_body").scrollTop = $("log_body").scrollHeight;
    }

    //Primitive approach to linkifying a message
    function linkify(msg) {
        //Don't linkify HTML messages
        if (msg.includes("<")) return msg;

        msg = msg.split(" ");
        let nmsg = [];
        msg.forEach((word) => {
            if (word.startsWith("http://") || word.startsWith("https://")) {
                nmsg.push(
                    "<a href='" + word + "' target='_blank'>" + word + "</a>",
                );
            } else nmsg.push(word);
        });
        return nmsg.join(" ");
    }

    const SCHIZO_MARKS = [
        "̴", "̵", "̶", "̷", "̸", "̹", "̺", "̻", "̼", "ͅ", "͇", "͈",
        "͉", "͍", "͎", "͓", "͚", "͛", "͆", "̚", "̕", "͠", "͜", "͢", "҉", "͞",
    ];
    const SCHIZO_GUILT = "IT'S ALL YOUR FAULT";

    function schizoHash(text) {
        let hash = 0;
        for (let i = 0; i < text.length; i++)
            hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
        return Math.abs(hash);
    }

    function schizoText(text, intensity = 1) {
        let output = "";
        for (let i = 0; i < text.length; i++) {
            let character = text[i];
            output += character;
            if (/\s/.test(character)) continue;
            let seed =
                (schizoHash(`${text}:${i}:${character}`) + i * 17) >>> 0;
            let count = intensity + seed % Math.max(2, intensity + 1);
            for (let j = 0; j < count; j++)
                output += SCHIZO_MARKS[(seed + j * 7) % SCHIZO_MARKS.length];
        }
        return output;
    }

    function schizoRng(seed) {
        let state = seed >>> 0;
        return () => {
            state = (state + 0x6d2b79f5) | 0;
            let value = Math.imul(state ^ (state >>> 15), 1 | state);
            value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
            return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
        };
    }

    function initSchizoElement(element) {
        if (!element || element.dataset.schizoLive) return;
        element.dataset.schizoLive = "1";
        let base = element.dataset.schizoBase
            ? decodeURIComponent(element.dataset.schizoBase)
            : element.textContent || "";
        element.dataset.schizoBase = encodeURIComponent(base);
        let random = schizoRng(schizoHash(`${base}|${element.innerHTML}`));
        if (!element.querySelector(".schizo-main")) {
            let original = element.innerHTML;
            element.innerHTML =
                `<span class="schizo-main">${original}</span>` +
                '<span class="schizo-overlay" hidden aria-hidden="true"></span>';
        }
        let overlay = element.querySelector(".schizo-overlay");
        if (!overlay) return;

        let clearState = () => {
            if (!element.isConnected) return;
            overlay.hidden = true;
            overlay.textContent = "";
            element.classList.remove("schizo-burst", "schizo-guilt");
        };

        let runCombo = (remaining) => {
            if (!element.isConnected) return;
            if (remaining <= 0) {
                clearState();
                let wait = 2500 + Math.floor(random() * 6500);
                setTimeout(() => runCombo(1 + Math.floor(random() * 5)), wait);
                return;
            }

            if (random() < 0.35) {
                overlay.textContent = SCHIZO_GUILT;
                overlay.hidden = false;
                element.classList.remove("schizo-burst");
                element.classList.add("schizo-guilt");
                setTimeout(() => runCombo(remaining - 1), 1000);
                return;
            }

            overlay.textContent = schizoText(
                base,
                3 + Math.floor(random() * 4),
            );
            overlay.hidden = false;
            element.classList.remove("schizo-guilt");
            element.classList.add("schizo-burst");
            setTimeout(
                () => runCombo(remaining - 1),
                1000 + Math.floor(random() * 2000),
            );
        };

        setTimeout(() => runCombo(1 + Math.floor(random() * 5)), 1800 + Math.floor(random() * 4200));
    }

    function initSchizoMarkup(root = document) {
        for (let element of root.querySelectorAll
            ? root.querySelectorAll("gay-schizo")
            : [])
            initSchizoElement(element);
    }

    function watchSchizoMarkup() {
        if (
            typeof MutationObserver === "undefined" ||
            watchSchizoMarkup.started
        )
            return;
        watchSchizoMarkup.started = true;
        initSchizoMarkup(document);
        let observer = new MutationObserver((mutations) => {
            for (let mutation of mutations) {
                for (let node of mutation.addedNodes) {
                    if (!(node instanceof Element)) continue;
                    if (node.matches("gay-schizo")) initSchizoElement(node);
                    initSchizoMarkup(node);
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", watchSchizoMarkup, {
            once: true,
        });
    else watchSchizoMarkup();

    function renderRoomBrowser() {
        const list = $("room_browser_list");
        if (!list) return;
        const filter = $("room_browser_filter").value.trim().toLowerCase();
        const allRooms = Array.isArray(window.avalonRoomBrowserRooms)
            ? window.avalonRoomBrowserRooms
            : [];
        const roomsById = new Map(
            allRooms
                .filter((entry) => entry && isValidFavoriteRoom(entry.id))
                .map((entry) => [
                    entry.id,
                    { id: entry.id, count: Math.max(0, Number(entry.count) || 0) },
                ]),
        );
        favoriteRooms.forEach((roomId) => {
            if (!roomsById.has(roomId))
                roomsById.set(roomId, { id: roomId, count: 0 });
        });
        const visibleRooms = [...roomsById.values()]
            .filter(
                (entry) =>
                    entry.id.toLowerCase().includes(filter) &&
                    (!showFavoriteRoomsOnly || favoriteRooms.includes(entry.id)),
            )
            .sort(
                (left, right) =>
                    Number(favoriteRooms.includes(right.id)) -
                        Number(favoriteRooms.includes(left.id)) ||
                    right.count - left.count ||
                    left.id.localeCompare(right.id),
            );
        const status = $("room_browser_status");
        status.textContent = showFavoriteRoomsOnly
            ? `${visibleRooms.length} favorite room${visibleRooms.length === 1 ? "" : "s"}`
            : `${visibleRooms.length} room${visibleRooms.length === 1 ? "" : "s"} · ${allRooms.length} active · ${favoriteRooms.length} saved`;
        list.replaceChildren();

        if (visibleRooms.length === 0) {
            const empty = document.createElement("div");
            empty.className = "aero-empty";
            empty.textContent = showFavoriteRoomsOnly
                ? "No favorite rooms yet. Save a room with the star button."
                : filter
                  ? "No rooms match that search."
                  : "No active public rooms found.";
            list.appendChild(empty);
            return;
        }

        visibleRooms.forEach((entry) => {
            const row = document.createElement("div");
            row.className = "aero-room";
            const isCurrent = entry.id === room;
            if (isCurrent) row.classList.add("is-current");

            const nameWrap = document.createElement("div");
            nameWrap.className = "aero-name-wrap";

            const name = document.createElement("div");
            name.className = "aero-room-name";
            name.textContent = String(entry.id);
            nameWrap.appendChild(name);

            const meta = document.createElement("div");
            meta.className = "aero-room-meta";
            meta.textContent = "Public room";
            nameWrap.appendChild(meta);

            if (isCurrent) {
                const currentTag = document.createElement("span");
                currentTag.className = "aero-current-tag";
                currentTag.textContent = "You're here";
                name.appendChild(currentTag);
            }

            const favorite = favoriteRooms.includes(entry.id);
            const favoriteButton = document.createElement("button");
            favoriteButton.className = "aero-favorite";
            favoriteButton.type = "button";
            favoriteButton.textContent = favorite ? "★" : "☆";
            favoriteButton.setAttribute("aria-pressed", String(favorite));
            favoriteButton.setAttribute(
                "aria-label",
                favorite
                    ? `Remove ${entry.id} from favorites`
                    : `Add ${entry.id} to favorites`,
            );
            favoriteButton.title = favorite
                ? "Remove favorite"
                : "Add to favorites";
            favoriteButton.addEventListener("click", () => {
                toggleFavoriteRoom(entry.id);
                renderRoomBrowser();
            });

            const count = document.createElement("span");
            count.className = "aero-count";
            count.textContent = entry.count > 0
                ? `${entry.count} online`
                : "Saved · offline";

            const join = document.createElement("button");
            join.className = "aero-join";
            join.type = "button";
            join.textContent = isCurrent
                ? "Current"
                : room === ""
                  ? "Select"
                  : "Join";
            join.disabled = isCurrent;
            join.addEventListener("click", () => {
                if (room === "") {
                    const roomInput = $("room");
                    if (roomInput) roomInput.value = String(entry.id);
                    if (roomBrowserWindow) roomBrowserWindow.kill();
                    return;
                }
                navigateToRoom(String(entry.id), true);
            });

            row.append(nameWrap, count, favoriteButton, join);
            list.appendChild(row);
        });
    }

    function playPresenceSound(kind) {
        if (settings.joinLeaveSounds === false) return;
        const sound = new Audio(`./${kind}.mp3`);
        sound.volume = 0.35;
        const playback = sound.play();
        if (playback && typeof playback.catch === "function")
            playback.catch(() => {});
    }

    class agent {
        constructor(x, y, upub) {
            let id = upub.guid;
            let image = upub.color;
            let sheet =
                sheets[image] == undefined ? sheets["bonzi"] : sheets[image];
            this.x = x;
            this.y = y;
            this.ttsmute = false;
            this.toppad = sheet.toppad;
            this.w = sheet.spritew;
            this.h = sheet.spriteh;
            this.anims = sheet.anims;
            this.id = upub.guid;
            this.lx = x;
            this.ly = y;
            this.pub = upub;

            this.physics = {
                x: x,
                y: y,
                rotation: 0,
                velocityX: 0,
                velocityY: 0,
                angularVelocity: 0,
                gravity: 2,
                isFalling: false,
                exploded: false,
            };
            this.element = this.parent;

            if (
                image.startsWith("http") &&
                settings.disableCCs
            )
                image = "purple";
            if (spritesheets[image] == undefined) {
                let img = new Image();
                img.crossOrigin = "anonymous";
                img.src = image;
                let spritesheet = new createjs.SpriteSheet({
                    images: [img],
                    frames: { width: 200, height: 160 },
                    animations: sheets.bonzi.anims,
                });
                this.sprite = new createjs.Sprite(spritesheet, "enter");
            } else
                this.sprite = new createjs.Sprite(spritesheets[image], "enter");
            this.sprite.x = x;
            this.sprite.y = y + this.toppad;
            stage.addChild(this.sprite);

            let bubbleclass =
                x > innerWidth / 2 - this.w / 2
                    ? "bubble-left"
                    : "bubble-right";
            if (mobile)
                bubbleclass =
                    y > innerHeight / 2 - this.h / 2
                        ? "bubble-top"
                        : "bubble-bottom";
            $("agent_content").insertAdjacentHTML(
                "beforeend",
                `
                <div id='` +
                    id +
                    `p' style='margin-top:` +
                    y +
                    `;margin-left:` +
                    x +
                    `;height: ` +
                    (this.h + sheet.toppad) +
                    `px;width: ` +
                    this.w +
                    `px;' class='agent_cont'>
                <span class='tag' id='` +
                    id +
                    `tg'></span>
                <span class='nametag' id='` +
                    id +
                     `n'><span id='` +
                     id +
                     `ri' class='role-icon' style='display:none;'></span><span id='` +
                    id +
                    `nn'>` +
                    this.pub.dispname +
                    `</span><span id='` +
                    id +
                    `nt'></span></span>
                <span class='` +
                    bubbleclass +
                    `' style='display: none;' id='` +
                    id +
                    `b' >
                <div id='` +
                    id +
                    `t' class='bubble_text'></div>
                </span>
                <div style='width:${this.w};height:${this.h};' id='${this.id}c'></div>
                </div>
                `,
            );
            this.parent = $(this.id + "p");
            this.hatElements = [];
            this.hat = [];
            this.setHat(
                Array.isArray(this.pub.hats) && this.pub.hats.length
                    ? this.pub.hats
                    : this.pub.hat,
            );
            updateRoleIcon(this.id, this.pub.role);
            $(id + "c").onclick = () => {
                if (this.lx == this.x && this.ly == this.y) this.cancel();
            };
            if (this.pub.tagged) {
                $(id + "tg").style.display = "inline-block";
                $(id + "tg").innerHTML = this.pub.tag;
            }

            //Move starter
            $(id + "c").addEventListener("mousedown", (mouse) => {
                movestart(mouse, this);
            });
            $(id + "c").addEventListener("touchstart", (mouse) => {
                movestart(mouse.touches[0], this);
            });
        }
        setHat(hat) {
            const selected = Array.isArray(hat) ? hat : [hat];
            this.hat = selected
                .filter((id) => typeof id === "string" && window.hats?.[id])
                .slice(0, 10);
            this.hatElements.forEach((element) => element.remove());
            this.hatElements = [];
            if (!this.parent) return;

            this.hat.forEach((id) => {
                const overlay = document.createElement("img");
                overlay.src = window.hats[id];
                overlay.alt = "";
                overlay.className = "hat-overlay";
                overlay.draggable = false;
                overlay.style.position = "absolute";
                overlay.style.left = "0";
                overlay.style.top = this.toppad + "px";
                overlay.style.width = this.w + "px";
                overlay.style.height = this.h + "px";
                overlay.style.pointerEvents = "none";
                overlay.style.zIndex = String(3 + this.hatElements.length);
                this.parent.appendChild(overlay);
                this.hatElements.push(overlay);
            });
        }
        update() {
            this.parent.style.marginLeft = this.x;
            this.parent.style.marginTop = this.y;
            this.sprite.x = this.x;
            this.sprite.y = this.y + this.toppad;
        }
        change(image) {
            this.cancel();
            let sheet = sheets[types[image]];
            let spritesheet;
            if (image.startsWith("http")) {
                if (settings.disableCCs) {
                    image = "purple";
                    spritesheet = spritesheets["purple"];
                } else {
                    let img = new Image();
                    img.crossOrigin = "anonymous";
                    img.src = image;
                    //Make new sheet
                    spritesheet = new createjs.SpriteSheet({
                        images: [img],
                        frames: { width: 200, height: 160 },
                        animations: sheets.bonzi.anims,
                    });
                }
            } else spritesheet = spritesheets[image];
            if (sheet == undefined) sheet = sheets["bonzi"];
            this.w = sheet.spritew;
            this.h = sheet.spriteh;
            this.toppad = sheet.toppad;
            this.pub.color = image;

            //Re-size parent
            $(this.id + "p").style.width = this.w;
            $(this.id + "p").style.height = this.h + sheet.toppad;
            $(this.id + "c").style.width = this.w;
            $(this.id + "c").style.height = this.h;

            //Re-create styleobject
            stage.removeChild(this.sprite);
            this.anims = sheet.anims;
            this.sprite = new createjs.Sprite(spritesheet, "idle");
            this.update();
            this.setHat(this.hat);
            stage.addChild(this.sprite);

            poscheck(this.id);
        }
        talk(write, say) {
            this.cancel();
            setTimeout(() => {
                $(this.id + "b").style.display = "block";
                if (say.startsWith("-") || this.ttsmute) say = "";
                else
                    say = desanitize(say)
                        .replace(/wtf/g, "what the fuck")
                        .replace(/tf/g, "the fuck")
                        .replace(/wth/g, "what the hell")
                        .replace(/omg/g, "oh my god")
                        .replace(/ftlog/g, "for the love of god")
                        .replace(/omfg/g, "oh my fucking god")
                        .replace(/oml/g, "oh my lord")
                        .replace(/idc/g, "i don't care")
                        .replace(/idgaf/g, "i don't give a fuck")
                        .replace(/idgad/g, "i don't give a damn")
                        .replace(/idgas/g, "i don't give a shit")
                        .replace(/sybau/g, "shut your bitchass up")
                        .replace(/syau/g, "shut your ass up")
                        .replace(/stfu/g, "shut the fuck up")
                        .replace(/syfm/g, "shut your fucking mouth")
                        .replace(/sym/g, "shut your mouth")
                        .replace(/gtfo/g, "get the fuck out")
                        .replace(/gtho/g, "get the hell out")
                        .replace(/lmao/g, "laughing my ass off")
                        .replace(/lmbo/g, "laughing my butt off")
                        .replace(/lmfao/g, "laughing my fucking ass off")
                        .replace(/rofl/g, "rolling on floor laughing")
                        .replace(/idk/g, "i don't know")
                        .replace(/idfk/g, "i don't fucking know")
                        .replace(/wtaf/g, "what the actual fuck")
                        .replace(/lol/g, "laughing out loud")
                        .replace(/thx/g, "thanks")
                        .replace(/ etc/gi, "E T C")
                        .replace(/ eg/gi, "egg");
                if (say != "")
                    speak.play(say, this.id, this.pub.voice, () => {
                        delete window.tts[this.id];
                        $(this.id + "b").style.display = "none";
                    });
                $(this.id + "t").innerHTML = linkify(write);
                pushlog(
                    "<font style='color:gray;font-size:14px;padding:2px;'>"+getCurrentTime()+"</font>" + "<br>" + 
                    "<font color='" +
                        this.pub.color +
                        "'>" +
                        this.pub.name +
                        ": </font>" +
                        linkify(write),
                );
            }, 100);
        }

        explode() {
            if (this.exploded) return;
            this.exploded = true;

            let startX = this.x;
            let startY = this.y;
            let elem = this.parent;

            let explosion = document.createElement("div");
            explosion.className = "explosion";
            explosion.style.left = startX + "px";
            explosion.style.top = startY + "px";
            document.body.appendChild(explosion);
            let sfx = new Audio("./explosion.mp3");
            sfx.volume = 0.5;
            sfx.play();

            elem.style.position = "fixed";
            elem.style.left = startX + "px";
            elem.style.top = startY + "px";
            elem.style.margin = "0";

            this.physics.x = 0;
            this.physics.y = 0;
            this.physics.rotation = 0;
            this.physics.velocityY = -20;
            this.physics.velocityX =
                (Math.random() * 10 + 5) * (Math.random() > 0.5 ? 1 : -1);
            this.physics.angularVelocity =
                (Math.random() * 30 + 20) * (Math.random() > 0.5 ? 1 : -1);

            const physicsInterval = setInterval(() => {
                this.physics.velocityY += 2;
                this.physics.x += this.physics.velocityX;
                this.physics.y += this.physics.velocityY;
                this.physics.rotation += this.physics.angularVelocity;

                let rotDeg = this.physics.rotation;
                let rotRad = rotDeg * (Math.PI / 180);

                elem.style.transform = `translate(${this.physics.x}px, ${this.physics.y}px) rotate(${rotDeg}deg)`;

                this.sprite.x = startX + this.physics.x;
                this.sprite.y = startY + this.physics.y + this.toppad;
                this.sprite.rotation = rotRad;

                if (frame > 60) {
                    elem.style.opacity = Math.max(0, 1 - (frame - 60) / 60);
                }

                if (frame > 120) {
                    clearInterval(physicsInterval);
                    explosion.remove();
                    setTimeout(() => {
                        this.kill(true);
                    }, 100);
                }
            }, 33);

            setTimeout(() => {
                if (explosion.parentNode) {
                    explosion.remove();
                }
            }, 1000);
        }

        fling() {
            if (this.flinging) return;
            this.flinging = true;
            const startX = this.x;
            const startY = this.y;
            const direction = Math.random() > 0.5 ? 1 : -1;
            const totalFrames = 54;
            let frame = 0;
            const interval = setInterval(() => {
                frame += 1;
                const progress = frame / totalFrames;
                const arc = Math.sin(Math.PI * progress);
                const offsetX = direction * arc * Math.min(380, innerWidth * 0.45);
                const offsetY = -arc * Math.min(280, innerHeight * 0.42);
                const rotation = direction * arc * 250;

                this.parent.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`;
                this.sprite.x = startX + offsetX;
                this.sprite.y = startY + offsetY + this.toppad;
                this.sprite.rotation = rotation * (Math.PI / 180);

                if (frame >= totalFrames) {
                    clearInterval(interval);
                    this.parent.style.transform = "";
                    this.sprite.rotation = 0;
                    this.update();
                    this.flinging = false;
                }
            }, 33);
        }

        actqueue(list, i) {
            if (i == 0) this.cancel();
            if (i >= list.length) return;
            if (list[i].say == undefined) list[i].say = list[i].text;
            if (list[i].type == 0) {
                setTimeout(() => {
                    $(this.id + "t").innerHTML = linkify(list[i].text);
                    $(this.id + "b").style.display = "block";
                    if (!this.ttsmute)
                        speak.play(
                            list[i].say
                                // .replace(/[!:;]/g, "") // You can't say exclamation...
                                .replace(/ etc/gi, "E T C")
                                .replace(/ eg/gi, "egg"),
                            this.id,
                            this.pub.voice,
                            () => {
                                delete window.tts[this.id];
                                $(this.id + "b").style.display = "none";
                                i++;
                                this.actqueue(list, i);
                            },
                        );
                    else {
                        setTimeout(() => {
                            delete window.tts[this.id];
                            $(this.id + "b").style.display = "none";
                            i++;
                            this.actqueue(list, i);
                        }, 2000);
                    }
                    pushlog(
                        "<font style='color:gray;font-size:14px;padding:2px;'>"+getCurrentTime()+"</font>" + 
                        "<br>" + 
                        "<font color='" +
                            this.pub.color +
                            "'>" +
                            this.pub.name +
                            ": </font>" +
                            list[i].text,
                    );
                }, 100);
            } else {
                if (this.anims[list[i].anim] == undefined) {
                    i++;
                    this.actqueue(list, i);
                    return;
                }
                let animlen =
                    this.anims[list[i].anim].frames != undefined
                        ? this.anims[list[i].anim].frames.length
                        : this.anims[list[i].anim][1] -
                          this.anims[list[i].anim][0];
                this.sprite.gotoAndPlay(list[i].anim);
                setTimeout(
                    () => {
                        i++;
                        this.actqueue(list, i);
                    },
                    (1000 / 15) * animlen,
                );
            }
        }
        kill(playignore) {
            this.cancel();
            if (!playignore) {
                this.sprite.gotoAndPlay("leave");
                let animlen =
                    (1000 / 15) * (this.anims.leave[1] - this.anims.leave[0]);
                setTimeout(() => {
                    stage.removeChild(this.sprite);
                    $(this.id + "p").remove();
                }, animlen);
            } else {
                stage.removeChild(this.sprite);
                $(this.id + "p").remove();
            }
            delete agents[this.id];
        }
        cancel() {
            $(this.id + "b").style.display = "none";
            $(this.id + "t").innerHTML = "";
            if (
                window.tts[this.id] != undefined &&
                window.tts[this.id].started
            ) {
                window.tts[this.id].stop();
                window.tts[this.id] = undefined;
            } else if (window.tts[this.id] != undefined) {
                window.tts[this.id].start = () => {};
                window.tts[this.id] = undefined;
            }
            this.sprite.stop();
            this.sprite.gotoAndPlay("idle");
            //If left, remove (BUG FIX)
            if (agents[this.id] == undefined) {
                stage.removeChild(this.sprite);
                $(this.id + "p").remove();
            }
        }
    }

    function poscheck(agent) {
        agent = agents[agent];
        if (agent.x > innerWidth - agent.w) agent.x = innerWidth - agent.w;
        if (agent.y > innerHeight - 32 - agent.h)
            agent.y = innerHeight - 32 - agent.h;
        //Find new bubble location.
        if (agent.x > innerWidth / 2 - agent.w / 2 && !mobile)
            $(agent.id + "b").className = "bubble-left";
        else if (!mobile) $(agent.id + "b").className = "bubble-right";
        else if (agent.y > innerHeight / 2 - agent.h / 2)
            $(agent.id + "b").className = "bubble-top";
        else $(agent.id + "b").className = "bubble-bottom";
        agent.update();
    }

    function mousemove(mouse) {
        if (!moving || (mouse.touches == undefined && innerWidth < innerHeight))
            return;
        if (mouse.touches != undefined) mouse = mouse.touches[0];
        //Find new x. If new x above or below limits, set it to appropriate limit.
        target.x = Math.max(
            minx,
            Math.min(innerWidth - target.w, mouse.clientX - target.offsetx),
        );

        //Do the same as above to Y
        target.y = Math.max(
            0,
            Math.min(
                innerHeight - target.h - 32,
                mouse.clientY - target.offsety,
            ),
        );

        //Find new bubble location.
        if ($(target.id + "b") != undefined) {
            if (mobile)
                $(target.id + "b").className =
                    target.y > innerHeight / 2 - target.h / 2
                        ? "bubble-top"
                        : "bubble-bottom";
            else
                $(target.id + "b").className =
                    target.x > innerWidth / 2 - target.w / 2
                        ? "bubble-left"
                        : "bubble-right";
        }
        target.update();
    }
    function mouseup(mouse) {
        moving = false;
    }

    function movehandler() {
        //Moving
        document.addEventListener("mousemove", mousemove);
        document.addEventListener("mouseup", mouseup);
        document.addEventListener("touchmove", mousemove);
        document.addEventListener("touchend", mouseup);

        //On resize
        window.addEventListener("resize", () => {
            $("bonzicanvas").width = innerWidth;
            $("bonzicanvas").height = innerHeight;
            stage.updateViewport(innerWidth, innerHeight);
            Object.keys(agents).forEach(poscheck);
        });

        document.addEventListener("contextmenu", (mouse) => {
            moving = false;
            mouse.preventDefault();
            //Find agent the mouse is over
            let bid = -1;
            Object.keys(agents).forEach((akey) => {
                //Check if within bounds of an agent. Pretty long condition.
                if (
                    mouse.clientX > agents[akey].x &&
                    mouse.clientX < agents[akey].x + agents[akey].w &&
                    mouse.clientY > agents[akey].y &&
                    mouse.clientY <
                        agents[akey].y + agents[akey].h + agents[akey].toppad
                )
                    bid = akey;
            });

            //Contextmenu if found passing agent through
            if (bid > -1) {
                //Define the contextmenu upon click (so it can be dynamic)
                let cmenu = [
                    {
                        type: 0,
                        name: "Cancel",
                        callback: (passthrough) => {
                            passthrough.cancel();
                        },
                    },
                    {
                        type: 0,
                        name: agents[bid].ttsmute ? "Unmute TTS" : "Mute TTS",
                        callback: (passthrough) => {
                            passthrough.ttsmute = !passthrough.ttsmute;
                        },
                    },
                    {
                        type: 0,
                        name: "Get Stats",
                        callback: (passthrough) => {
                            new msWindow(
                                passthrough.pub.name + "'s stats",
                                `
                            <table>
                            <tr>
                            <td class="side">
                            <img src="./img/assets/lookup.ico">
                            </td>
                            <td>
                            <span class="win_text">
                            <table style="margin-left: 15px;">
                            <tr><td>Name:</td><td>${passthrough.pub.name}</td></tr>
                            <tr><td>Color:</td><td>${passthrough.pub.color}</td></tr>
                            <tr><td>Joined:</td><td>${passthrough.pub.joined} minutes ago</td></tr>
                            <tr><td>GUID:</td><td>${passthrough.id}</td></tr>
                            </table>
                            </span>
                            </td>
                            </tr>
                            </table>`,
                            );
                        },
                    },
                    {
                        type: 1,
                        name: "Messages",
                        items: [
                            {
                                type: 0,
                                name: "Hail",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "hail",
                                        param: passthrough.pub.name,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Direct Message",
                                callback: (passthrough) => {
                                    window.talkstate = 1;
                                    $("talkcard").innerHTML =
                                        "Sending a private message to " +
                                        passthrough.pub.name +
                                        " <i class='fa fa-times' onclick='this.parentElement.style.display=\"none\";window.talkstate=0;'></i>";
                                    talktarget = passthrough.id;
                                    $("talkcard").style.display =
                                        "inline-block";
                                },
                            },
                            {
                                type: 0,
                                name: "Reply",
                                callback: (passthrough) => {
                                    window.talkstate = 2;
                                    $("talkcard").innerHTML =
                                        "Replying to " +
                                        passthrough.pub.name +
                                        " <i class='fa fa-times' onclick='this.parentElement.style.display=\"none\";window.talkstate=0;'></i>";
                                    talktarget = passthrough.id;
                                    $("talkcard").style.display =
                                        "inline-block";
                                },
                            },
                            {
                                type: 0,
                                name: "Hey, NAME!",
                                callback: (passthrough) => {
                                    socket.emit(
                                        "talk",
                                        `Hey, ${passthrough.pub.name}!`,
                                    );
                                },
                            },
                        ],
                    },
                    {
                        type: 1,
                        name: "Insults",
                        items: [
                            {
                                type: 0,
                                name: "Call an Asshole",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "asshole",
                                        param: passthrough.pub.name,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Call an Bass",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "bass",
                                        param: passthrough.pub.name,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Pastule",
                                callback: (passthrough) => {
                                    socket.emit(
                                        "talk",
                                        passthrough.pub.name +
                                            " stop being a pastule.",
                                    );
                                },
                            },
                            {
                                type: 0,
                                name: "Call a Stupid Bitch",
                                callback: (passthrough) => {
                                    socket.emit(
                                        "talk",
                                        passthrough.pub.name +
                                            " You're a stupid bitch, you're a stupid fucking bitch, I can't believe how dumb you are...",
                                    );
                                },
                            },
                            {
                                type: 0,
                                name: "Tell user to be quiet",
                                callback: (passthrough) => {
                                    socket.emit(
                                        "talk",
                                        passthrough.pub.name +
                                            (Math.random() > 0.5
                                                ? ", shut the fuck up."
                                                : ", shut up"),
                                    );
                                },
                            },
                        ],
                    },
                ];

                if (level >= 1) {
                    cmenu.push({
                        type: 1,
                        name: "Fun (MOD)",
                        items: [
                            {
                                type: 0,
                                name: "Toggle Bless",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "bless",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "User Edit",
                                callback: (passthrough) => {
                                    useredit.name = passthrough.pub.name;
                                    useredit.id = passthrough.id;
                                    const publicHats =
                                        Array.isArray(passthrough.pub.hats) &&
                                        passthrough.pub.hats.length
                                            ? passthrough.pub.hats
                                            : passthrough.pub.hat
                                              ? [passthrough.pub.hat]
                                              : [];
                                    useredit.newhats = publicHats.join(" ");
                                    showUserEdit();
                                },
                            },
                            {
                                type: 0,
                                name: "Remove Chatbar",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "nochatbar",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Add Chatbar",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "yeschatbar",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Nuke",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "nuke",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Fling",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "fling",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Nuke (BDOTGAY)",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "explode",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Make him brainrotted",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "rotbrain",
                                        param: passthrough.id,
                                    });
                                },
                            },
                        ],
                    });

                    cmenu.push({
                        type: 1,
                        name: "Moderation (MOD)",
                        items: [
                            {
                                type: 0,
                                name: agents[bid].pub.locked
                                    ? "Stat Unlock"
                                    : "Stat Lock",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "statlock",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: agents[bid].pub.muted ? "Unmute" : "Mute",
                                disabled: level <= 1,
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "mute",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Silent Mute",
                                disabled: level <= 1,
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "smute",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Blacklist Crosscolor",
                                disabled: level <= 2,
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "blacklistcc",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Kick",
                                disabled: level <= 1,
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "kick",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Shadow Kick",
                                disabled:
                                    level < 2 || agents[bid].id === selfGuid,
                                callback: (passthrough) => {
                                    if (
                                        !confirm(
                                            `Quietly disconnect ${passthrough.pub.name}?`,
                                        )
                                    )
                                        return;
                                    socket.emit("command", {
                                        command: "shadowkick",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Deadify / Restore",
                                disabled:
                                    level < 2 || agents[bid].id === selfGuid,
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "deadify",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Redirect to Room",
                                disabled:
                                    level < 2 || agents[bid].id === selfGuid,
                                callback: (passthrough) => {
                                    showRedirectDialog(passthrough);
                                },
                            },
                            {
                                type: 0,
                                name: "Redirect to Website",
                                disabled:
                                    level < 2 || agents[bid].id === selfGuid,
                                callback: (passthrough) => {
                                    showWebsiteRedirectDialog(passthrough);
                                },
                            },
                            {
                                type: 0,
                                name:
                                    agents[bid].pub.isJanitor === true
                                        ? "Remove Janitor"
                                        : "Appoint Janitor",
                                disabled: level < 4 || agents[bid].id === selfGuid,
                                callback: (passthrough) => {
                                    const appoint =
                                        passthrough.pub.isJanitor !== true;
                                    if (
                                        !confirm(
                                            `${appoint ? "Appoint" : "Remove"} ${passthrough.pub.name} ${appoint ? "as" : "from"} Janitor?`,
                                        )
                                    )
                                        return;
                                    socket.emit("command", {
                                        command: appoint
                                            ? "appointjanitor"
                                            : "removejanitor",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Force Message",
                                disabled: level < 3,
                                callback: (passthrough) => {
                                    const message = prompt(
                                        "Message to make " +
                                            passthrough.pub.name +
                                            " say:",
                                        "",
                                    );
                                    if (!message || message.trim() === "") return;
                                    socket.emit("command", {
                                        command: "force-message",
                                        param: passthrough.id + " " + message,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "BAN",
                                disabled: level <= 2,
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "banmenu",
                                        param: passthrough.id,
                                    });
                                },
                            },
                        ],
                    });
                }
                if (level >= 4) {
                    cmenu.push({
                        type: 1,
                        name: "Gamer POPE CMD",
                        items: [
                            {
                                type: 0,
                                name: "Force Message",
                                callback: (passthrough) => {
                                    const message = prompt(
                                        "Message to make " +
                                            passthrough.pub.name +
                                            " say:",
                                        "",
                                    );
                                    if (!message || message.trim() === "") return;
                                    socket.emit("command", {
                                        command: "force-message",
                                        param: passthrough.id + " " + message,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Canvas Ban",
                                callback: (passthrough) => {
                                    if (
                                        !confirm(
                                            "Canvas Ban " +
                                                passthrough.pub.name +
                                                "? They will be redirected to 401 Unauthorized.",
                                        )
                                    )
                                        return;
                                    socket.emit("command", {
                                        command: "canvasban",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Set Tag",
                                callback: (passthrough) => {
                                    new msWindow(
                                        "Change Tag",
                                        `
                                        <h1>Change ${passthrough.pub.name}'s tag</h1>
                                        <input id="new_tag">
                                    `,
                                        60,
                                        60,
                                        innerWidth - 120,
                                        undefined,
                                        [
                                            {
                                                name: "SUBMIT",
                                                callback: () => {
                                                    socket.emit("command", {
                                                        command: "tagsom",
                                                        param:
                                                            passthrough.id +
                                                            " " +
                                                            $("new_tag").value,
                                                    });
                                                },
                                            },
                                            { name: "cancel" },
                                        ],
                                    );
                                },
                            },
                            {
                                type: 0,
                                name: "Get Heads",
                                callback: (passthrough) => {},
                            },
                            {
                                type: 0,
                                name: "Cinema Restart",
                                callback: () => {
                                    socket.emit("command", {
                                        command: "cinema",
                                        param: "restart",
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Cinema Tracker",
                                callback: () => {
                                    socket.emit("command", {
                                        command: "cinema",
                                        param: "tracker",
                                    });
                                },
                            },
                        ],
                    });
                }
                if (level >= 5) {
                    cmenu.push({
                        type: 1,
                        name: "OVERPOWERED",
                        items: [
                            {
                                type: 0,
                                name: "LARP Detector",
                                callback: (passthrough) => {
                                    socket.emit("command", {
                                        command: "larpdetector",
                                        param: passthrough.id,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Force Command",
                                callback: (passthrough) => {
                                    const commandLine = prompt(
                                        "Enter any server command and its arguments. Use {TARGET} to insert this player's ID where needed.",
                                        "deadify {TARGET}",
                                    );
                                    if (!commandLine || !commandLine.trim()) return;
                                    socket.emit("command", {
                                        command: "forcecommand",
                                        param: `${passthrough.id} ${commandLine.trim()}`,
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Manage Godwords",
                                callback: async () => {
                                    const category = prompt(
                                        "Choose status, godword, kingwords, lowkingwords, or popewords.",
                                        "status",
                                    );
                                    if (!category) return;
                                    const normalizedCategory =
                                        category.trim().toLowerCase();
                                    if (normalizedCategory === "status") {
                                        socket.emit("command", {
                                            command: "managegodwords",
                                            param: "status",
                                        });
                                        return;
                                    }
                                    if (
                                        ![
                                            "godword",
                                            "kingwords",
                                            "lowkingwords",
                                            "popewords",
                                        ].includes(normalizedCategory)
                                    ) {
                                        alert("Choose one of the listed word groups.");
                                        return;
                                    }
                                    const actions =
                                        normalizedCategory === "godword"
                                            ? "set or clear"
                                            : "add or remove";
                                    const action = prompt(
                                        `For ${normalizedCategory}, choose ${actions}.`,
                                    );
                                    if (!action) return;
                                    const normalizedAction =
                                        action.trim().toLowerCase();
                                    if (
                                        normalizedCategory === "godword" &&
                                        normalizedAction === "clear"
                                    ) {
                                        socket.emit("command", {
                                            command: "managegodwords",
                                            param: "clear godword",
                                        });
                                        return;
                                    }
                                    const allowedActions =
                                        normalizedCategory === "godword"
                                            ? ["set"]
                                            : ["add", "remove"];
                                    if (!allowedActions.includes(normalizedAction)) {
                                        alert(`Choose ${actions}.`);
                                        return;
                                    }
                                    const word = prompt(
                                        "Enter the word. It will be hashed in this browser before sending.",
                                    );
                                    if (!word) return;
                                    try {
                                        const hash =
                                            await hashRoleWordLocally(word);
                                        socket.emit("command", {
                                            command: "managegodwords",
                                            param: `${normalizedAction} ${normalizedCategory} ${hash}`,
                                        });
                                    } catch {
                                        alert(
                                            "Secure browser hashing is unavailable; no word was sent.",
                                        );
                                    }
                                },
                            },
                            {
                                type: 0,
                                name: "Toggle Server Sanitizing",
                                callback: () => {
                                    if (
                                        !confirm(
                                            "Toggle sanitizing for the entire server?",
                                        )
                                    )
                                        return;
                                    socket.emit("command", {
                                        command: "toggle-sanitizing",
                                        param: "",
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Audit Center",
                                callback: () => {
                                    socket.emit("command", {
                                        command: "audit-center",
                                        param: "",
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Server Status",
                                callback: () => {
                                    socket.emit("command", {
                                        command: "server-status",
                                        param: "",
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Database Snapshot",
                                callback: () => {
                                    socket.emit("command", {
                                        command: "database-snapshot",
                                        param: "",
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Restart Server",
                                callback: () => {
                                    if (
                                        !confirm(
                                            "Restart the server for everyone?",
                                        )
                                    )
                                        return;
                                    socket.emit("command", {
                                        command: "restart-server",
                                        param: "",
                                    });
                                },
                            },
                            {
                                type: 0,
                                name: "Database Reset",
                                callback: () => {
                                    if (
                                        !confirm(
                                            "Reset transient room state, activity logs, video state, and audit history?",
                                        )
                                    )
                                        return;
                                    socket.emit("command", {
                                        command: "database-reset",
                                        param: "",
                                    });
                                },
                            },
                        ],
                    });
                }
                window.cont = contextmenu(
                    cmenu,
                    mouse.clientX,
                    mouse.clientY,
                    agents[bid],
                    window.cont,
                );
            }
        });
    }

    function showRedirectDialog(target) {
        if ($("redirect_room_id")) return;
        new msWindow(
            `Redirect ${target.pub.name}`,
            `<p>Choose the room this user should join.</p>
             <label for="redirect_room_id">Room ID:</label>
             <input id="redirect_room_id" maxlength="64" autocomplete="off">`,
            undefined,
            undefined,
            undefined,
            undefined,
            [
                {
                    name: "REDIRECT",
                    callback: () => {
                        const destination = $("redirect_room_id").value.trim();
                        if (!/^[A-Za-z0-9 _-]{1,64}$/.test(destination)) {
                            alert(
                                "Use 1–64 letters, numbers, spaces, hyphens, or underscores for the room ID.",
                            );
                            return;
                        }
                        socket.emit("command", {
                            command: "redirect",
                            param: `${target.id} ${destination}`,
                        });
                    },
                },
                { name: "CANCEL" },
            ],
        );
        $("redirect_room_id").focus();
    }

    function showWebsiteRedirectDialog(target) {
        if ($("redirect_website_url")) return;
        new msWindow(
            `Redirect ${target.pub.name} to a website`,
            `<p>Enter a public HTTPS website. The recipient must confirm before leaving Avalon.</p>
             <label for="redirect_website_url">Website URL:</label>
             <input id="redirect_website_url" type="url" maxlength="2048" placeholder="https://example.com" autocomplete="off">`,
            undefined,
            undefined,
            undefined,
            undefined,
            [
                {
                    name: "SEND",
                    callback: () => {
                        const enteredUrl = $(
                            "redirect_website_url",
                        ).value.trim();
                        let destination;
                        try {
                            destination = new URL(enteredUrl);
                        } catch {
                            alert("Enter a valid HTTPS website URL.");
                            return;
                        }
                        const hostname =
                            destination.hostname.toLowerCase();
                        const isIpLiteral =
                            hostname.startsWith("[") ||
                            /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
                        if (
                            destination.protocol !== "https:" ||
                            destination.username ||
                            destination.password ||
                            destination.port ||
                            !hostname.includes(".") ||
                            isIpLiteral ||
                            [".localhost", ".local", ".internal", ".lan"].some(
                                (suffix) =>
                                    hostname === suffix.slice(1) ||
                                    hostname.endsWith(suffix),
                            )
                        ) {
                            alert(
                                "Use a public HTTPS website URL without credentials or a custom port.",
                            );
                            return;
                        }
                        socket.emit("command", {
                            command: "redirectuser",
                            param: `${target.id} ${encodeURIComponent(
                                destination.href,
                            ).replace(/[!'()*]/g, (character) =>
                                `%${character.charCodeAt(0).toString(16)}`,
                            )}`,
                        });
                    },
                },
                { name: "CANCEL" },
            ],
        );
        $("redirect_website_url").focus();
    }

    function talk() {
        let say = $("chatbar").value;
        if (window.talkstate == 2) {
            $("talkcard").style.display = "none";
            window.talkstate = 0;
            socket.emit("command", {
                command: "reply",
                param: talktarget + " " + say,
            });
        } else if (window.talkstate == 1) {
            $("talkcard").style.display = "none";
            window.talkstate = 0;
            socket.emit("command", {
                command: "dm",
                param: talktarget + " " + say,
            });
        } else if (say.startsWith("/")) {
            //Parse command
            let cmd = say.split(" ");
            let command = cmd[0].substring(1);
            cmd.splice(0, 1);
            let param = cmd.join(" ");
            if (typeof clientcommands[command] != "function")
                socket.emit("command", { command: command, param: param });
            else clientcommands[command](param);
            if (
                command == "kingmode" ||
                command == "godmode" ||
                command == "pgodmode" ||
                command == "adminmode"
            ) {
                settings.autorun = { command: command, param: param };
                document.cookie = compileCookie(settings);
            }
        } else if (
            say.startsWith("https://youtube.com/watch?v=") ||
            say.startsWith("https://www.youtube.com/watch?v=") ||
            say.startsWith("https://youtu.be/")
        ) {
            socket.emit("command", { command: "youtube", param: say });
        } else {
            socket.emit("talk", say);
        }
        $("chatbar").value = "";
    }

    function getCurrentTime() {
        const now = new Date();

        // Get hours in 12-hour format
        let hours = now.getHours();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12; // Convert 0 to 12

        // Get minutes and pad with leading zero if needed
        const minutes = now.getMinutes().toString().padStart(2, '0');

        // Return formatted time string
        return `${hours}:${minutes} ${ampm}`;
      }

    var settingse = false;
    socket.on("alert", (alrt) => {
        if (alrt.alert !== "off") {
            banner.style.visibility = "visible";
            banner.innerHTML = "ALERT: " + alrt.alert;
        } else {
            banner.style.visibility = "hidden";
        }
    });
    function setup(logindata) {
        const restoreAutojoin = sessionStorage.getItem(
            "avalon-restore-autojoin",
        );
        if (restoreAutojoin !== null) {
            settings.autojoin = restoreAutojoin === "true";
            sessionStorage.removeItem("avalon-restore-autojoin");
            document.cookie = compileCookie(settings);
        }
        let sfx = new Audio("/startup.wav");
        sfx.volume = 0.5;
        sfx.play();
        if (!location.href.includes("mini.html")) {
            $("settingsUi").onclick = () => {
                clientcommands.settings();
            };
            $("appletsUi").onclick = () => {
                clientcommands.applets();
            };
        }
        if (window.ticker == undefined)
            window.ticker = setInterval(() => {
                stage.update();
            }, 17);
        error_id = "error_disconnect";
        $("error_page").style.display = "none";
        $("error_restart").style.display = "none";
        $("error_disconnect").style.display = "none";

        level = logindata.level;
        isJanitor = logindata.isJanitor === true;
        selfGuid = logindata.guid || "";
        isCinemaRoom = logindata.roomname === "cinema";
        cinemaVideos = [];
        cinemaCurrentVideoId = "";
        cinemaPlaybackId = 0;
        cinemaHistory = readCinemaHistory();
        if (isCinemaRoom) {
            updateByoutube({ videoId: "" });
            updateCinemaVideos(logindata.cinemaVideos);
        } else {
            updateByoutube(logindata.byoutube);
        }
        renderRoyalLog(logindata.royalLog);
        //Show main UI
        $("room_name").innerHTML = logindata.roomname;
        $("room_count").innerHTML = Object.keys(logindata.users).length;
        room = logindata.roomname;
        $("error_room").innerHTML = logindata.roomname;
        $("room_priv").innerHTML = logindata.roompriv ? "private" : "public";
        $("login").style.display = "none";
        $("content").style.display = "block";
        if (logindata.owner) $("room_owner").style.display = "block";

        //Create agents
        Object.keys(logindata.users).forEach((userkey) => {
            let user = logindata.users[userkey];
            let type =
                sheets[types[user.color]] == undefined
                    ? sheets["bonzi"]
                    : sheets[types[user.color]];
            let x =
                Math.floor(Math.random() * (innerWidth - type.spritew - minx)) +
                minx;
            let y = Math.floor(
                Math.random() * (innerHeight - type.spriteh - 32 - type.toppad),
            );
            agents[userkey] = new agent(x, y, user);
        });

        $("chatbar").addEventListener("keydown", (key) => {
            if (key.which == 13) talk();
        });
        $("chatbar").addEventListener("keyup", () => {
            let newstate = $("chatbar").value.startsWith("/")
                ? 2
                : $("chatbar").value != ""
                  ? 1
                  : 0;
            if (typestate != newstate) {
                socket.emit("typing", newstate);
                typestate = newstate;
            }
        });
        //Autorun
        if (
            settings.autorun != undefined &&
            settings.autorun.command.endsWith("mode")
        )
            socket.emit("command", {
                command: settings.autorun.command,
                param: settings.autorun.param,
            });

        //Socket event listeners
        socket.on("leave", (guid) => {
            if (!agents[guid]) return;
            playPresenceSound("leave");
            pushlog(
                "<font style='color:gray;font-size:14px;padding:2px;'>SERVER</font>" + 
                "<br>" + 
                agents[guid].pub.dispname + " left the server.");
            agents[guid].kill();
            $("room_count").innerHTML = Object.keys(agents).length;
        });
        socket.on("join", (user) => {
            let sheet =
                sheets[types[user.color]] == undefined
                    ? sheets["bonzi"]
                    : sheets[types[user.color]];
            let x =
                Math.floor(
                    Math.random() * (innerWidth - sheet.spritew - minx),
                ) + minx;
            let y = Math.floor(
                Math.random() *
                    (innerHeight - sheet.spriteh - 32 - sheet.toppad),
            );
            agents[user.guid] = new agent(x, y, user);
            playPresenceSound("join");
            $("room_count").innerHTML = Object.keys(agents).length;
            pushlog(
                "<font style='color:gray;font-size:14px;padding:2px;'>SERVER</font>" + 
                "<br>" + 
                user.dispname + " joined the server.");
        });
        socket.on("update", (user) => {
            if (!agents[user.guid]) {
                return;
            }
            const agent = agents[user.guid];
            const incomingHats =
                Array.isArray(user.hats) && user.hats.length
                    ? user.hats
                    : user.hat
                      ? [user.hat]
                      : [];
            if (JSON.stringify(incomingHats) !== JSON.stringify(agent.hat)) {
                agent.setHat(incomingHats);
            }

            // Also update other user properties
            $(agents[user.guid].id + "nt").innerHTML = user.muted
                ? "<br>(MUTED)"
                : user.typing;
            agents[user.guid].typing = user.typing;

            if (user.dispname != agents[user.guid].pub.dispname)
                $(agents[user.guid].id + "nn").innerHTML = user.dispname;
            const nextRole =
                typeof user.role === "string" ? user.role : "";
            if (nextRole != agents[user.guid].pub.role) {
                agents[user.guid].pub.role = nextRole;
                updateRoleIcon(user.guid, nextRole);
            }

            if (user.tag != agents[user.guid].pub.tag && user.tagged) {
                $(user.guid + "tg").innerHTML = user.tag;
                $(user.guid + "tg").style.display = "inline-block";
            } else if (!user.tagged) $(user.guid + "tg").style.display = "none";

            let oldcolor = agents[user.guid].pub.color;
            agents[user.guid].pub = user;

            if (user.color != oldcolor) agents[user.guid].change(user.color);
        });
        socket.on("pending_images", renderPendingImages);
        socket.on("image_pending", (data) => {
            if (data && data.message) pushlog(data.message);
            if (data && data.error) pushlog(data.error);
        });
        socket.on("byoutube", (state) => {
            if (!isCinemaRoom) updateByoutube(state);
        });
        socket.on("cinema_videos", (videoIds) => {
            if (isCinemaRoom) updateCinemaVideos(videoIds);
        });
        socket.on("cinema_restart", () => {
            if (isCinemaRoom) startLocalCinemaVideo();
        });
        socket.on("cinema_tracker_request", () => {
            if (isCinemaRoom) showLocalCinemaTracker();
        });
        socket.on("cinema_manager", (data) => {
            if (!data || !Array.isArray(data.videoIds)) return;
            if (!$("cinema-manager-list")) {
                cinemaManagerWindow = new msWindow(
                    "Manage Cinema Videos",
                    `<style>
                        #cinema-manager-panel {
                            box-sizing: border-box;
                            width: min(560px, 78vw);
                            padding: 20px;
                            color: #2d2337;
                            border: 1px solid #ded6df;
                            border-radius: 10px;
                            background: #f4f0e9;
                            font-family: "Segoe UI", Tahoma, sans-serif;
                        }
                        #cinema-manager-panel * { box-sizing: border-box; }
                        #cinema-manager-panel h2 {
                            margin: 0;
                            color: #281b35;
                            font-size: 21px;
                            letter-spacing: -.02em;
                        }
                        #cinema-manager-panel p {
                            margin: 6px 0 16px;
                            color: #766e7c;
                            font-size: 12px;
                            line-height: 1.5;
                        }
                        #cinema-manager-status {
                            min-height: 16px;
                            margin: 0 0 10px;
                            color: #75647f;
                            font-size: 11px;
                        }
                        #cinema-manager-list {
                            display: grid;
                            gap: 0;
                            max-height: 320px;
                            overflow: auto;
                            border: 1px solid #ded6df;
                            border-radius: 8px;
                            background: #fcfaf7;
                        }
                        .cinema-manager-row {
                            display: flex;
                            align-items: center;
                            gap: 12px;
                            padding: 10px 12px;
                            border-bottom: 1px solid #e9e3e9;
                        }
                        .cinema-manager-row:last-child { border-bottom: 0; }
                        .cinema-manager-id {
                            min-width: 0;
                            flex: 1;
                            overflow: hidden;
                            color: #30223b;
                            font-size: 12px;
                            font-weight: 600;
                            text-overflow: ellipsis;
                            white-space: nowrap;
                        }
                        .cinema-manager-open {
                            padding: 6px 9px;
                            border: 1px solid #d8d0dc;
                            border-radius: 5px;
                            background: #fff;
                            color: #59436a;
                            font: 600 11px "Segoe UI", Tahoma, sans-serif;
                            text-decoration: none;
                            cursor: pointer;
                        }
                        .cinema-manager-empty {
                            padding: 22px 14px;
                            color: #766d7a;
                            font-size: 12px;
                            text-align: center;
                        }
                        #cinema-manager-panel {
                            position: relative;
                            width: min(600px, 78vw);
                            overflow: hidden;
                            padding: 20px;
                            color: #164b62;
                            border: 1px solid rgba(255,255,255,.96);
                            border-radius: 16px;
                            background:
                                radial-gradient(ellipse at 92% 3%, rgba(255,255,255,.88), transparent 25%),
                                linear-gradient(145deg, #f0fdff 0%, #c5f1f6 48%, #92d9e8 100%);
                            box-shadow: inset 0 1px 0 #fff, 0 10px 24px rgba(17,86,120,.24);
                        }
                        #cinema-manager-panel::before {
                            display: block;
                            height: 4px;
                            margin: -20px -20px 18px;
                            background: linear-gradient(90deg, #d9ffff, #7bd9e8 48%, #329ec2);
                            content: "";
                        }
                        .cinema-manager-header {
                            display: flex;
                            align-items: center;
                            gap: 12px;
                            margin: 0 0 16px;
                        }
                        .cinema-manager-orb {
                            width: 38px;
                            height: 38px;
                            flex: 0 0 38px;
                            border: 1px solid rgba(255,255,255,.96);
                            border-radius: 50%;
                            background: radial-gradient(circle at 32% 24%, #fff 0%, #e0ffff 18%, #68d6e8 55%, #268eb8 100%);
                            box-shadow: inset 0 1px 2px #fff, 0 3px 9px rgba(16,102,147,.32);
                        }
                        .cinema-manager-kicker {
                            margin: 0 0 3px;
                            color: #39758a;
                            font-size: 9px;
                            font-weight: 700;
                            letter-spacing: .17em;
                            text-transform: uppercase;
                        }
                        .cinema-manager-commands {
                            display: grid;
                            gap: 7px;
                            margin: 0 0 12px;
                        }
                        .cinema-manager-command {
                            padding: 8px 11px;
                            border: 1px solid rgba(255,255,255,.9);
                            border-radius: 10px;
                            background: rgba(255,255,255,.58);
                            color: #27647b;
                            font-size: 11px;
                            box-shadow: inset 0 1px #fff;
                        }
                        .cinema-manager-command strong {
                            display: block;
                            margin-bottom: 3px;
                            color: #15516d;
                        }
                        .cinema-manager-command code {
                            display: block;
                            overflow-wrap: anywhere;
                            color: #174e64;
                            font: 600 11px Consolas, monospace;
                        }
                        #cinema-manager-panel h2 {
                            color: #15516d;
                            font: 600 20px "Segoe UI", Tahoma, sans-serif;
                            text-shadow: 0 1px #fff;
                        }
                        #cinema-manager-panel p { margin: 3px 0 0; color: #39758a; }
                        #cinema-manager-status { color: #347085; }
                        #cinema-manager-list {
                            display: grid;
                            gap: 7px;
                            max-height: 300px;
                            overflow: auto;
                            padding: 2px 4px 2px 2px;
                        }
                        .cinema-manager-row {
                            gap: 12px;
                            padding: 10px 12px;
                            border: 1px solid rgba(255,255,255,.9);
                            border-radius: 12px;
                            background: linear-gradient(110deg, rgba(255,255,255,.84), rgba(229,255,255,.62));
                            box-shadow: inset 0 1px #fff, 0 2px 7px rgba(28,100,129,.12);
                        }
                        .cinema-manager-id { color: #1a5871; }
                        .cinema-manager-open {
                            padding: 7px 11px;
                            border: 1px solid rgba(255,255,255,.96);
                            border-radius: 10px;
                            background: linear-gradient(#fbffff, #b5edf0 48%, #83d4df);
                            color: #174e64;
                            box-shadow: inset 0 1px #fff, 0 2px 4px rgba(21,96,128,.14);
                        }
                        .cinema-manager-empty {
                            padding: 22px 14px;
                            color: #39758a;
                            border: 1px dashed rgba(64,142,167,.5);
                            border-radius: 12px;
                            background: rgba(255,255,255,.4);
                        }
                        @media(max-width: 480px) {
                            #cinema-manager-panel { padding: 14px; }
                            #cinema-manager-panel::before { margin: -14px -14px 14px; }
                        }
                    </style>
                    <section id="cinema-manager-panel" aria-label="Approved cinema videos">
                        <header class="cinema-manager-header">
                            <span class="cinema-manager-orb" aria-hidden="true"></span>
                            <div>
                                <div class="cinema-manager-kicker">Avalon · Cinema library</div>
                                <h2>Approved videos</h2>
                                <p>Manage the approved playlist with chat commands. Changes update this list immediately.</p>
                            </div>
                        </header>
                        <div class="cinema-manager-commands" aria-label="Cinema video commands">
                            <div class="cinema-manager-command">
                                <strong>Add a video</strong>
                                <code>/managecinemavideos add [YOUTUBE ID]</code>
                            </div>
                            <div class="cinema-manager-command">
                                <strong>Remove a listed video</strong>
                                <code>/managecinemavideos remove [YOUTUBE ID]</code>
                            </div>
                        </div>
                        <div id="cinema-manager-status" role="status" aria-live="polite"></div>
                        <div id="cinema-manager-list" aria-live="polite"></div>
                    </section>`,
                    undefined,
                    undefined,
                    undefined,
                    undefined,
                    [{ name: "Close" }],
                );
            }

            const list = $("cinema-manager-list");
            const status = $("cinema-manager-status");
            if (!list || !status) return;
            status.textContent =
                data.message ||
                `${data.videoIds.length} approved video${data.videoIds.length === 1 ? "" : "s"}`;
            list.replaceChildren();

            if (!data.videoIds.length) {
                const empty = document.createElement("div");
                empty.className = "cinema-manager-empty";
                empty.textContent = "No videos approved yet. Add one above to get started.";
                list.appendChild(empty);
                return;
            }

            data.videoIds.forEach((videoId) => {
                const row = document.createElement("div");
                row.className = "cinema-manager-row";
                const id = document.createElement("span");
                id.className = "cinema-manager-id";
                id.textContent = String(videoId);
                const open = document.createElement("a");
                open.className = "cinema-manager-open";
                open.href = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
                open.target = "_blank";
                open.rel = "noopener noreferrer";
                open.textContent = "Open";
                row.append(id, open);
                list.appendChild(row);
            });
        });
        socket.on("royal_log", appendRoyalLogEntry);
        socket.on("royal_log_reset", () => renderRoyalLog([]));
        socket.on("talk", (text) => {
            agents[text.guid].talk(
                text.text,
                text.say == undefined ? text.text : text.say,
            );
        });
        socket.on("actqueue", (queue) => {
            agents[queue.guid].actqueue(queue.list, 0);
        });
        var banner = document.getElementById("banner");
        socket.on("update_self", (info) => {
            if (info.nuked) {
                $("bg").innerHTML =
                    "<img src='https://imgflip.com/s/meme/Nuclear-Explosion.jpg'>";
            }
            if (info.nochatbar) {
                $("chatbar_cont").style.display = "none";
            }
            if (info.yeschatbar) {
                $("chatbar_cont").style.display = "block";
            }
            level = info.level;
            if (info.roomowner) $("room_owner").style.display = "block";
        });
        socket.on("kick", (kicker) => {
            error_id = "error_kick";
            $("error_kicker").innerHTML = kicker;
        });
        socket.on("announce", (data) => {
        sendBrowserNotification(
            notificationText(data && data.title) || "BonziWorld announcement",
            {
                body:
                    notificationText(data && data.html) ||
                    "A new announcement is available.",
                tag: "bonziworld-announcement",
            },
        );
            // Generate random positions within the viewport
            const randX = Math.floor(Math.random() * (innerWidth - 300)); // adjust 300 to window width
            const randY = Math.floor(Math.random() * (innerHeight - 200)); // adjust 200 to window height

            // Spawn announcement window at random position
            announcements.push(
                new msWindow(
                    data.title,
                    data.html,
                    randX, // X position
                    randY, // Y position
                    300, // Width of window (adjust as needed)
                ),
            );

            // Keep only last 3 announcements
            if (announcements.length > 3) {
                announcements[0].kill();
                announcements.shift();
            }

            // Play sound effect
            let sfx = new Audio("/announce.wav");
            sfx.volume = 0.5;
            sfx.play();
        });
        socket.on("explode", (data) => {
            let agent = agents[data.guid];
            if (agent) {
                agent.explode();
            }
        });
        socket.on("fling", (data) => {
            const target = data && agents[data.guid];
            if (target) target.fling();
        });
        socket.on("poll", (data) => {
            const pollTitle = notificationText(data && data.title) || "New poll";
            sendBrowserNotification("BonziWorld poll", {
                body: pollTitle,
                tag: "bonziworld-poll",
            });
            if (poll != undefined) {
                poll.kill();
            }
            const escapePollText = (value) =>
                String(value == null ? "" : value)
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;")
                    .replace(/'/g, "&#39;");
            const options = Array.isArray(data && data.options)
                ? data.options.slice(0, 6)
                : [];
            if (options.length < 2) return;
            poll = new msWindow(
                "Poll from " + escapePollText(data.name),
                `
                <style>
                    #avalon-poll-question { max-width: 460px; margin: 8px 0 16px; overflow-wrap: anywhere; }
                    #avalon-poll-options { display: grid; gap: 8px; min-width: 280px; }
                    .avalon-poll-option { position: relative; width: 100%; min-height: 42px; overflow: hidden; text-align: left; }
                    .avalon-poll-fill { position: absolute; inset: 0 auto 0 0; width: 0; background: rgba(40,150,220,.22); pointer-events: none; }
                    .avalon-poll-label, .avalon-poll-count { position: relative; z-index: 1; padding: 0 10px; }
                    .avalon-poll-count { float: right; }
                </style>
                <h2 id="avalon-poll-question">${escapePollText(data.title)}</h2>
                <div id="avalon-poll-options">${options.map((option, index) => `
                    <button type="button" class="msBtn avalon-poll-option" data-poll-index="${index}">
                        <span class="avalon-poll-fill"></span>
                        <span class="avalon-poll-label">${escapePollText(option.label)}</span>
                        <span class="avalon-poll-count">0</span>
                    </button>`).join("")}
                </div>
                <p id="avalon-poll-summary">0 votes${data.durationMinutes ? ` · Closes in ${data.durationMinutes} min` : ""}</p>
                `,
                undefined,
                undefined,
                innerWidth / 2,
            );
            document.querySelectorAll("#avalon-poll-options .avalon-poll-option")
                .forEach((button) => {
                    button.onclick = () => socket.emit("command", {
                        command: "vote",
                        param: button.dataset.pollIndex,
                    });
                });
            const updatePollResults = (pollData) => {
                const totalVotes = Number(pollData.totalVotes) || 0;
                (pollData.options || []).forEach((option, index) => {
                    const button = document.querySelector(
                        `#avalon-poll-options [data-poll-index="${index}"]`,
                    );
                    if (!button) return;
                    const votes = Number(option.votes) || 0;
                    const fill = button.querySelector(".avalon-poll-fill");
                    const count = button.querySelector(".avalon-poll-count");
                    if (fill)
                        fill.style.width =
                            totalVotes > 0 ? `${(votes / totalVotes) * 100}%` : "0%";
                    if (count) count.textContent = `${votes} vote${votes === 1 ? "" : "s"}`;
                });
                const summary = $("avalon-poll-summary");
                if (summary)
                    summary.textContent = `${totalVotes} vote${totalVotes === 1 ? "" : "s"}`;
            };
            updatePollResults(data);
            // play sound effect 
            let sfx = new Audio("/poll.wav");
            sfx.volume = 0.5;
            sfx.play();
        });
        socket.on("vote", (data) => {
            if (poll == undefined) return;
            const totalVotes = Number(data.totalVotes) || 0;
            (data.options || []).forEach((option, index) => {
                const button = document.querySelector(
                    `#avalon-poll-options [data-poll-index="${index}"]`,
                );
                if (!button) return;
                const votes = Number(option.votes) || 0;
                const fill = button.querySelector(".avalon-poll-fill");
                const count = button.querySelector(".avalon-poll-count");
                if (fill)
                    fill.style.width =
                        totalVotes > 0 ? `${(votes / totalVotes) * 100}%` : "0%";
                if (count) count.textContent = `${votes} vote${votes === 1 ? "" : "s"}`;
            });
            const summary = $("avalon-poll-summary");
            if (summary)
                summary.textContent = `${totalVotes} vote${totalVotes === 1 ? "" : "s"}`;
        });
        socket.on("poll_closed", () => {
            document
                .querySelectorAll("#avalon-poll-options .avalon-poll-option")
                .forEach((button) => {
                    button.disabled = true;
                });
            const summary = $("avalon-poll-summary");
            if (summary) summary.textContent += " · Poll closed";
        });
        socket.on("banwindow", (data) => {
            new msWindow(
                "Banning " + data.name,
                `
          <table>
          <tr>
          <td class="side">
          <img src="./img/assets/ban.ico">
          </td>
          <td>
          <span class="win_text">
          <table style="margin-left: 10px;">
           <tr>Banning ${data.name}, IP ${data.ip}</tr>
           <tr><td>Duration:</td><td>
           <select id="ban_duration">
             <option value="permanent">Permanent</option>
             <option value="5m">5 minutes</option>
             <option value="15m">15 minutes</option>
             <option value="1h">1 hour</option>
             <option value="3h">3 hours</option>
           </select>
           </td></tr>
          <tr><td>Reason:</td><td><input id="reason"></td></tr>
          </table>
          </span>
          </td>
          </tr>
          </table>
          `,
                undefined,
                undefined,
                undefined,
                undefined,
                [
                    { name: "CANCEL" },
                    {
                        name: "BAN",
                        callback: () => {
                            socket.emit("command", {
                                command:
                                    $("ban_duration").value === "permanent"
                                        ? "permban"
                                        : "tempban",
                                param:
                                    data.ip +
                                    " " +
                                    ($("ban_duration").value === "permanent"
                                        ? ""
                                        : $("ban_duration").value + " ") +
                                    $("reason").value,
                            });
                        },
                    },
                ],
            );
        });
        socket.on("window", (data) => {
            new msWindow(data.title, data.html);
        });
    }

    function start() {
        requestBrowserNotifications();
        socket.emit("login", {
            name: $("nickname").value,
            room: $("room").value,
            color: settings.color,
            roleToken: settings.roleToken,
            roleCredential: settings.roleCredential,
            janitorCredential: settings.janitorCredential,
        });
        settings.name =
            $("nickname").value.replace(/ /g, "") == ""
                ? "Anonymous"
                : $("nickname").value;
        document.cookie = compileCookie(settings);
        $("login_card").style.display = "none";
        $("loading").style.display = "block";
    }

    function tile() {
        let x = 0;
        let sx = 0;
        let y = 0;
        Object.keys(agents).forEach((agent) => {
            agent = agents[agent];
            agent.x = x;
            agent.y = y;
            agent.update();
            x += agent.w;
            if (x > innerWidth - agent.w) {
                x = sx;
                y += agent.h;
            }
            if (y > innerHeight - agent.w - 32) {
                sx += 20;
                x = sx;
                y = 0;
            }
        });
    }

    //So the speaking isn't affected by sanitization
    function desanitize(text) {
        return text
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&lbrack;/g, "square bracket");
    }

    window.onload = () => {
        //Ad check
        if (window.cordova != undefined) {
            $("betaapp").style.display = "inline-block";
        }
        $("bonzicanvas").width = innerWidth;
        $("bonzicanvas").height = innerHeight;
        const canvas = $("bonzicanvas");
        let webglAvailable = false;
        try {
            webglAvailable =
                Boolean(canvas.getContext("webgl")) ||
                Boolean(canvas.getContext("experimental-webgl"));
        } catch (error) {
            webglAvailable = false;
        }
        if (webglAvailable) {
            try {
                stage = new createjs.StageGL(canvas, { transparent: true });
            } catch (error) {
                webglAvailable = false;
            }
        }
        // StageGL is optional. Preview sandboxes and some mobile browsers do
        // not expose WebGL, but the classic 2D renderer supports the same
        // scene graph and keeps the chat usable.
        if (!webglAvailable) stage = new createjs.Stage(canvas);
        if (settings.bg == undefined) settings.bg = "";
        if (settings.theme == undefined) settings.theme = "./themes/5112.css";
        if (settings.disableCCs == undefined) settings.disableCCs = false;
        if (settings.autojoin == undefined) settings.autojoin = false;
        if (settings.joinLeaveSounds == undefined)
            settings.joinLeaveSounds = true;
        if (settings.color == undefined) settings.color = "";
        if (settings.bg.startsWith("http"))
            $("bg").innerHTML +=
                "<img src='" + settings.bg.replace(/["'<>]/g, "") + "'></img>";
        $("content").addEventListener("mouseup", (mouse) => {
            if (mouse.touches != undefined) mouse = mouse.touches[0];
            if (window.cont != undefined && mouse.button != 2)
                window.cont = killmenus(window.cont);
        });
        movehandler();
        if (settings.name != undefined) $("nickname").value = settings.name;
        if (settings.room != undefined) $("room").value = settings.room;
        if (settings.welcome != welcomeversion) {
            new msWindow(
                "Welcome to Avalon!",
                `<h1>Welcome to BonziWORLD Avalon!</h1>
                <p>Welcome to Avalon, a live chatroom inspired by the Windows Longhorn desktop.</p>
                <p>Choose a nickname and an optional room in the next step. Leave the room blank to join the default room.</p>
                <p>By pressing Continue, you confirm you are over 13 and agree to the <a href='tac.html' target='_blank' rel='noopener'>Terms &amp; Conditions</a>. Read the <a href='readme.html' target='_blank' rel='noopener'>README</a> for the rules.</p>
                <p style='color:#b00020'><b>Adults only: you must be over 13 to use this service. Chat may contain offensive content.</b></p>
                `,
                undefined,
                undefined,
                undefined,
                undefined,
                [
                    {
                        name: "CONTINUE",
                        callback: () => {
                            new msWindow(
                                "Quick setup",
                                `<h2>Set up your room</h2>
                                <p>These preferences are saved in this browser. You can change them later in Settings.</p>
                                <div class='first-run-setup'>
                                    <label for='first_run_name'>Nickname</label>
                                    <input id='first_run_name' maxlength='32' autocomplete='nickname' placeholder='Choose a nickname'>
                                    <label for='first_run_room'>Room ID <span>(optional)</span></label>
                                    <input id='first_run_room' maxlength='64' autocomplete='off' placeholder='Leave blank for the default room'>
                                    <label for='first_run_theme'>Desktop theme</label>
                                    <select id='first_run_theme'>
                                        <option value='./themes/5112.css'>Longhorn 5112</option>
                                        <option value='./themes/5259.css'>Vista 5259</option>
                                        <option value='./themes/5270.css'>Vista 5270</option>
                                        <option value='./themes/5060.css'>Vista 5060</option>
                                        <option value='./themes/dceglass.css'>DCE Glass</option>
                                        <option value='./themes/dcemetal.css'>DCE Metal</option>
                                        <option value='./themes/windowsxp.css'>Windows XP</option>
                                    </select>
                                </div>`,
                                undefined,
                                undefined,
                                undefined,
                                undefined,
                                [
                                    {
                                        name: "SAVE SETUP",
                                        callback: () => {
                                            settings.name =
                                                $("first_run_name").value.trim() ||
                                                "Anonymous";
                                            settings.room =
                                                $("first_run_room").value.trim();
                                            settings.theme =
                                                $("first_run_theme").value;
                                            settings.welcome = welcomeversion;
                                            $("nickname").value = settings.name;
                                            $("room").value = settings.room;
                                            $("theme").href = settings.theme;
                                            document.cookie =
                                                compileCookie(settings);
                                        },
                                    },
                                    {
                                        name: "SKIP",
                                        callback: () => {
                                            settings.welcome = welcomeversion;
                                            document.cookie =
                                                compileCookie(settings);
                                        },
                                    },
                                ],
                            );

                            $("first_run_name").value = settings.name || "";
                            $("first_run_room").value = settings.room || "";
                            const setupTheme = $("first_run_theme");
                            const currentTheme =
                                settings.theme || "./themes/5112.css";
                            if (
                                ![...setupTheme.options].some(
                                    (option) =>
                                        option.value === currentTheme,
                                )
                            ) {
                                const currentOption =
                                    document.createElement("option");
                                currentOption.value = currentTheme;
                                currentOption.textContent =
                                    "Current custom theme";
                                setupTheme.appendChild(currentOption);
                            }
                            setupTheme.value = currentTheme;
                            $("first_run_name").focus();
                        },
                    },
                ],
            );
        }
        $("loading").style.display = "none";
        $("login_card").style.display = "block";
        socket.on("login", setup);
        socket.on("role_credential", (data) => {
            settings.roleCredential =
                data && typeof data.credential === "string"
                    ? data.credential
                    : "";
            document.cookie = compileCookie(settings);
        });
        socket.on("janitor_credential", (data) => {
            settings.janitorCredential =
                data && typeof data.credential === "string"
                    ? data.credential
                    : "";
            isJanitor = !!settings.janitorCredential;
            document.cookie = compileCookie(settings);
        });
        if (settings.autojoin)
            socket.emit("login", {
                name: settings.name,
                color: settings.color,
                room: settings.room || "default",
                roleToken: settings.roleToken,
                roleCredential: settings.roleCredential,
                janitorCredential: settings.janitorCredential,
            });
        //rejoiner
        socket.io.on("reconnect", () => {
            if (
                (error_id == "error_disconnect" ||
                    error_id == "error_restart") &&
                room != ""
            ) {
                //Clear previous event listeners
                socket.off("leave");
                socket.off("join");
                socket.off("update");
                socket.off("kick");
                socket.off("announce");
                socket.off("talk");
                socket.off("actqueue");
                socket.off("update_self");
                socket.off("banwindow");
                socket.off("rawdata");
                socket.off("window");
                //Setup
                socket.emit("login", {
                    name: settings.name,
                    color: settings.color,
                    room: room,
                    roleToken: settings.roleToken,
                    roleCredential: settings.roleCredential,
                    janitorCredential: settings.janitorCredential,
                });
            }
        });

        //Bind keys
        $("card_login").onsubmit = start;
        $("login_button").onclick = start;
        $("login_button").onkeydown = (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                start();
            }
        };
        $("send_button").onclick = () => {
            typestate = 0;
            socket.emit("typing", 0);
            talk();
        };
        $("send_button").click = () => {
            socket.disconnect();
        };
        $("send_button").dispatchEvent = () => {
            socket.disconnect();
        };
        $("tile").onclick = tile;
        $("logshow").onclick = showlog;
        $("log_close").onclick = closelog;
        if (
            settings.theme == "/themes/windowsvista.css" ||
            settings.theme == "https://bonziworld.org/themes/windowsvista.css"
        ) {
            if (mobile) {
                $("logo_mobile").src = "/img/logovista_mobile.png";
            } else {
                $("logo_login").src = "/img/logovista.png";
            }
        }
    };

    //Error Handling
    socket.on("error", (error) => {
        $("login_error").innerHTML = error;
        $("login_error").style.display = "block";
        $("login_card").style.display = "block";
        $("loading").style.display = "none";
    });
    socket.on("ban", (data) => {
        error_id = "error_ban";
        $("banned_by").innerHTML = data.bannedby;
        $("own_ip").innerHTML = data.ip;
        $("ban_reason").innerHTML = data.reason;
    });
    socket.on("canvasban", () => {
        window.location.replace("./401.html");
    });
    socket.on("restart", () => {
        error_id = "error_restart";
    });
    socket.on("redirect_room", (destination) => {
        navigateToRoom(destination, true);
    });
    socket.on("redirect_website", (destination) => {
        let website;
        try {
            website = new URL(destination);
        } catch {
            return;
        }
        const hostname = website.hostname.toLowerCase();
        const isIpLiteral =
            hostname.startsWith("[") ||
            /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
        if (
            website.protocol !== "https:" ||
            website.username ||
            website.password ||
            website.port ||
            !hostname.includes(".") ||
            isIpLiteral ||
            [".localhost", ".local", ".internal", ".lan"].some(
                (suffix) =>
                    hostname === suffix.slice(1) ||
                    hostname.endsWith(suffix),
            )
        )
            return;
        if (
            confirm(
                `A moderator wants to send you to this website:\n\n${website.href}\n\nLeave Avalon and continue?`,
            )
        )
            window.location.assign(website.href);
    });
    socket.on("disconnect", () => {
        Object.keys(agents).forEach((agent) => {
            agents[agent].kill(true);
        });
        $("error_page").style.display = "block";
        $(error_id).style.display = "block";
    });
    socket.on("rawdata", (d) => {
        alert(d);
    });

    function showlog() {
        $("log_cont").style.display = "inline-block";
        $("logshow").style.visibility = "hidden";
        if (!location.href.includes("mini.html")) {
            $("settingsUi").style.visibility = "hidden";
            $("appletsUi").style.visibility = "hidden";
        }
        minx = $("log_cont").clientWidth;
        $("log_body").scrollTop = $("log_body").scrollHeight;
        //Move all bonzis out of the way
        Object.keys(agents).forEach((agent) => {
            agent = agents[agent];
            if (agent.x < $("log_cont").clientWidth) {
                agent.x = $("log_cont").clientWidth;
                agent.update();
            }
        });
    }
    function closelog() {
        $("log_cont").style.display = "none";
        $("logshow").style.visibility = "visible";
        if (!location.href.includes("mini.html")) {
            $("settingsUi").style.visibility = "visible";
            $("appletsUi").style.visibility = "visible";
        }
        minx = 0;
    }

    //Cookie functions
    function parseCookie(cookie) {
        let settings = {};
        cookie = cookie.split("; ");
        cookie.forEach((item) => {
            let key = item.substring(0, item.indexOf("="));
            let param = item.substring(item.indexOf("=") + 1, item.length);
            if (key == "settings") {
                try {
                    settings = JSON.parse(
                        atob(param.replace(/_/g, "/").replace(/-/g, "+")),
                    );
                } catch (exc) {
                    console.log("COOKIE ERROR. RESETTING.");
                    document.cookie = compileCookie({});
                }
            }
        });
        return settings;
    }
    function compileCookie(cookie) {
        let date = new Date();
        date.setDate(new Date().getDate() + 365);
        document.cookie =
            "settings=" +
            btoa(JSON.stringify(cookie))
                .replace(/\//g, "_")
                .replace(/\+/g, "-") +
            "; expires=" +
            date;
    }

    function navigateToRoom(destination, forceJoin) {
        if (typeof destination !== "string") return;
        destination = destination.trim();
        if (
            !/^[A-Za-z0-9 _-]{1,64}$/.test(destination) ||
            ["__proto__", "constructor", "prototype"].includes(destination)
        ) {
            alert("Use 1–64 letters, numbers, spaces, hyphens, or underscores for the room ID.");
            return;
        }
        if (destination === room) return;

        settings.room = destination;
        if (forceJoin) {
            sessionStorage.setItem(
                "avalon-restore-autojoin",
                String(Boolean(settings.autojoin)),
            );
            settings.autojoin = true;
        }
        document.cookie = compileCookie(settings);
        location.reload();
    }

    function clearCookie() {
        document.cookie.split("; ").forEach((item) => {
            document.cookie = item + "; expires=Thu, 18 Dec 2013 12:00:00 UTC;";
        });
    }

    function showUserEdit() {
        new msWindow(
            "Editing " + useredit.name + "#" + useredit.id,
            `
            <table>
            <tr>
            <td class="side">
            <img src="./img/assets/lookup.webp">
            </td>
            <td>
            <span class="win_text">
            <table style="margin-left: 10px;">
            <tr><td>Name:</td><td><input id="newname"></td></tr>
            <tr><td>Color:</td><td><input id="newcolor"></td></tr>
            <tr><td>Hats:</td><td><input id="newhats" placeholder="space-separated hat names"></td></tr>
            </table>
            <input type="submit" style="display:none;">
            </span>
            </td>
            </tr>
            </table>
            `,
            undefined,
            undefined,
            undefined,
            undefined,
            [
                {
                    name: "SUBMIT",
                    callback: () => {
                        submitUserEdit(
                            $("newname").value,
                            $("newcolor").value,
                            $("newhats").value,
                        );
                    },
                },
                { name: "CANCEL" },
            ],
        );
        $("newhats").value = useredit.newhats;
    }

    function submitUserEdit(newname, newcolor, newhats) {
        useredit.newname = newname;
        useredit.newcolor = newcolor;
        useredit.newhats = newhats;
        socket.emit("command", {
            command: "useredit",
            param: JSON.stringify(useredit),
        });
    }

    function changeSettings(
        crosscolors,
        bg,
        autojoin,
        name,
        theme,
        color,
        joinLeaveSounds,
    ) {
        var colorse = ["red", "green", "blue", "5259", "5270", "5112", "5060", "dceglass", "dcemetal", "black", "windowsxp", ];
        if (colorse.includes(theme)) theme = "/themes/" + theme + ".css";

        //This function will do stuff soon!
        settings.theme = theme;
        settings.disableCCs = crosscolors;
        settings.bg = bg;
        settings.autojoin = autojoin;
        settings.name = name;
        settings.color = color;
        settings.joinLeaveSounds = joinLeaveSounds;
        document.cookie = compileCookie(settings);
    }

    //Useful to add in for spritesheets, JS doesn't have a default range function
    function range(bottom, to) {
        let x = [];
        for (i = bottom; i <= to; i++) {
            x.push(i);
        }
        return x;
    }

    //SET THEME
    if (settings.theme != undefined) {
        $("theme").href = settings.theme;
    }
})();
