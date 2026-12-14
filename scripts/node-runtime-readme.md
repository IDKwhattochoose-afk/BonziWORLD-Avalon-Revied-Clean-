# BonziWorld Fork — Node.js source

## Requirements

- Node.js 18 or newer
- npm
- `tar` available on `PATH` to build or download a source archive from the running server

## Run the server

From this directory, install dependencies and start the app:

```sh
npm install
npm start
```

Then open `http://localhost:3000`. Set the `PORT` environment variable to use a
different port.

## Privileged role words

The current server's godword and role words are private credentials. They are
not embedded in this source archive: the private `data/` directory is excluded
when the archive is created. Configure your own instance at runtime with
`BONZI_GODWORD`, `BONZI_KINGWORDS`, `BONZI_LOW_KINGWORDS`, and
`BONZI_POPEWORDS`. The king and pope variables accept comma-separated lists.

The server hashes these raw values with SHA-256 when it starts. Do not pre-hash,
commit, or share them. If a private `data/role-words.json` exists, its stored
categories take precedence over the corresponding environment variables.

The server serves the client directly from `client/`; no frontend build is
required to run it.

## Local host role

A client connecting directly from the server machine through `localhost` or
`127.0.0.1` receives runlevel 6 for that session. Connections relayed through
a proxy (`X-Forwarded-For`) do not receive this role. Runlevel 6 includes the
existing runlevel 5 controls and can be used for commands configured with a
runlevel of 6.
