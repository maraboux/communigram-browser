# Communigram browser client

The browser client for [Communigram](https://communigram-demo.drkmb.com/): a project view drawn as a communication matrix instead of a timeline.

Rows are deliverables. Columns are the people, roles, and groups who produce them. A marker says how someone is involved. A line across a row is the conversation that produces that deliverable. An arrow from one row to the next is the handoff.

This repository is only that frontend. The original Communigram server is not published here. The client can run on its own with built-in sample projects, and it can also talk to a Communigram server when one is available.

## Demo

[communigram-demo.drkmb.com](https://communigram-demo.drkmb.com/) opens this client on a seeded project, Autonomous Sensor Platform R&D. The demo database resets daily at 04:00 CET, so edits made in the demo disappear at the next daily reset.

## What the client does

- Draws the matrix in SVG: rows, columns, markers, row connectors, and relationship arrows.
- Collapses rows and columns, and reroutes markers and arrows onto the visible owner.
- Selects a row, cell, marker, or arrow. Adds a task, a work-breakdown row, or a decision gate, and links one row to the next.
- Edits participation in a cell.
- Opens a project navigator with the plan, the owners, and enterprise resource, role, group, and calendar trees.
- Shows **My work**: the deliverables you are on, plus the one you receive and the one you hand off.
- Lists inbox items for validation and due dates, and can accept a deliverable, request changes, or send it for validation.

With no server, the client uses the sample projects in `src/fixtures`. Add `?mock=1` to the address to force that mode.

## Run

```sh
npm install
npm run dev
```

Open the local address Vite prints, usually `http://127.0.0.1:5173/`.

```sh
npm test
npm run build
```

## Layout

| Path | What it is |
| --- | --- |
| `src/matrix` | Projection of a project into visible rows, columns, markers, and arrows, and the SVG renderer |
| `src/app` | The workspace: navigation, editing, My work, inbox, and planning views |
| `src/api` | The client’s view of a project, including the optional live server calls |
| `src/domain` | The project, task, and validation types |
| `src/fixtures` | Sample projects used when no server is connected |
| `src/planning` | Gantt, workload, and progress views built from the same project |

## License

Copyright (C) 2026 ERMITE GmbH, Kehl, Germany.

Communigram browser client is licensed under the GNU AGPL-3.0. Commercial licenses are available from ERMITE GmbH for organizations that can't use AGPL terms; contact Kenneth Brown.
