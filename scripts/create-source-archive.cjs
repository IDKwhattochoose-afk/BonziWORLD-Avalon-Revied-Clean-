const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const projectRoot = path.resolve(__dirname, "..");
const excludedTopLevel = new Set([
    ".git",
    ".replit-artifact",
    "data",
    "dist",
    "node_modules",
]);

function createSourceArchive(archivePath) {
    const temporaryRoot = fs.mkdtempSync(
        path.join(os.tmpdir(), "bonziworld-node-source-"),
    );
    const stagedProject = path.join(temporaryRoot, "bonziworld-fork");
    try {
        fs.cpSync(projectRoot, stagedProject, {
            recursive: true,
            filter(sourcePath) {
                const relativePath = path.relative(projectRoot, sourcePath);
                if (!relativePath) return true;
                if (relativePath === "package.json") return false;
                const parts = relativePath.split(path.sep);
                if (excludedTopLevel.has(parts[0])) return false;
                if (
                    parts.some(
                        (part) =>
                            part === ".env" || part.startsWith(".env."),
                    )
                ) {
                    return false;
                }
                return relativePath !== "tsconfig.tsbuildinfo";
            },
        });

        fs.copyFileSync(
            path.join(__dirname, "node-package.json"),
            path.join(stagedProject, "package.json"),
        );
        fs.copyFileSync(
            path.join(__dirname, "node-runtime-readme.md"),
            path.join(stagedProject, "README-NODE.md"),
        );

        fs.mkdirSync(path.dirname(archivePath), { recursive: true });
        execFileSync(
            "tar",
            ["-czf", archivePath, "-C", temporaryRoot, "bonziworld-fork"],
            { stdio: "ignore" },
        );
        return archivePath;
    } finally {
        fs.rmSync(temporaryRoot, { recursive: true, force: true });
    }
}

module.exports = { createSourceArchive };
