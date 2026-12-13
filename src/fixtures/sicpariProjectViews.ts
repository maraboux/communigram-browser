import type {
  CommunigramMarkerKind,
  CommunigramProjectView,
  CommunigramProjectViewColumn,
  CommunigramProjectViewLine,
  CommunigramProjectViewMarker,
  CommunigramProjectViewRelationship,
} from "../domain/communigramProjectView";
import type { BackToBackCrossLink } from "../matrix/dualProjectMatrix";

const productProjectId = "sicpari-product";
const productionSystemProjectId = "sicpari-production-system";

const productColumns = [
  "QUALITY",
  "PRODUCTION",
  "DESIGN",
  "PURCHASING",
  "PROJECT CONTROLLING",
  "PROJECT PLANNING",
  "SALES",
  "R&D",
  "MARKETING",
  "STYLING",
  "TOP MANAGEMENT",
] as const;

const productionSystemColumns = [
  "TOP MANAGEMENT",
  "STYLING",
  "MARKETING",
  "R&D",
  "SALES",
  "PROJECT PLANNING",
  "PROJECT CONTROLLING",
  "ACMA",
  "PROJECTION",
  "PRODUCTION",
  "QUALITY",
] as const;

const productRows = [
  section("p-1.0", productProjectId, "Section 1.0", "Product idea or renewal of a model", 10),
  task("p-1.0.1", "p-1.0", "1.0.1", "Pre-development", 10),
  task("p-1.0.2", "p-1.0", "1.0.2", "Find out the demands of the market and the moves of competition", 20),
  task("p-1.0.3", "p-1.0", "1.0.3", "Coordination between departments and direction", 30),
  task("p-1.0.4", "p-1.0", "1.0.4", "QFD (Weight...)", 40),
  task("p-1.0.5", "p-1.0", "1.0.5", "Fixing the frame of product and project", 50),
  task("p-1.0.6", "p-1.0", "1.0.6", "Planning for sales", 60),
  task("p-1.0.7", "p-1.0", "1.0.7", "Proposition for integration of technical innovations", 70),
  task("p-1.0.8", "p-1.0", "1.0.8", "First styling of the car", 80),
  task("p-1.0.9", "p-1.0", "1.0.9", "Legislator's requirements", 90),

  section("p-1.1", productProjectId, "Section 1.1", "Planning of raw concept", 20),
  task("p-1.1.1", "p-1.1", "1.1.1", "Styling of the part", 10),
  task("p-1.1.2", "p-1.1", "1.1.2", "Definition concerning carry-over of parts from existing cars", 20),
  task("p-1.1.3", "p-1.1", "1.1.3", "Definition of after-sales, repair targets, requirements, assurance class", 30),
  task("p-1.1.4", "p-1.1", "1.1.4", "Estimation of global price targets with reference to existing cars", 40),
  task("p-1.1.5", "p-1.1", "1.1.5", "Estimation of number of car parts' variants needed", 50),
  task("p-1.1.6", "p-1.1", "1.1.6", "Integration of technical innovations", 60),
  task("p-1.1.7", "p-1.1", "1.1.7", "Proposition and decision concerning buy of parts", 70),
  task("p-1.1.8", "p-1.1", "1.1.8", "Description of the number of sub-parts", 80),
  task("p-1.1.9", "p-1.1", "1.1.9", "Integration of recycling and disassembly requirements", 90),
  task("p-1.1.10", "p-1.1", "1.1.10", "Definition of quality targets", 100),
  task("p-1.1.11", "p-1.1", "1.1.11", "Concept-FMEA (continuous)", 110),
  task("p-1.1.12", "p-1.1", "1.1.12", "Composition of the SE-Team", 120),

  section("p-1.2", productProjectId, "Section 1.2", "Raw concept", 30),
  task("p-1.2.1", "p-1.2", "1.2.1", "Proposition of technical solutions for assembly methods", 10),
  task("p-1.2.2", "p-1.2", "1.2.2", "Study concerning the manufacturing process", 20),
  task("p-1.2.3", "p-1.2", "1.2.3", "Definition of materials", 30),
  task("p-1.2.4", "p-1.2", "1.2.4", "Geometrical references for prototype parts", 40),
  task("p-1.2.5", "p-1.2", "1.2.5", "Planning the training of workers on the car", 50),
  task("p-1.2.6", "p-1.2", "1.2.6", "Drawings for raw concept prototypes for tests", 60),
  task("p-1.2.7", "p-1.2", "1.2.7", "Realisation of raw concept prototypes for tests", 70),
  task("p-1.2.8", "p-1.2", "1.2.8", "Tests (crash, vibration, torsion)", 80),
  task("p-1.2.9", "p-1.2", "1.2.9", "FMEA-results", 90),
  task("p-1.2.10", "p-1.2", "1.2.10", "Consideration of related car components", 100),
  task("p-1.2.11", "p-1.2", "1.2.11", "Iterative check of product costs and process targets", 110),
] as CommunigramProjectViewLine[];

const productionSystemRows = [
  section("ps-2.1", productionSystemProjectId, "Section 2.1", "Planning of raw concept", 10),
  task("ps-2.1.1", "ps-2.1", "2.1.1", "Press-tool requirements", 10),
  task("ps-2.1.2", "ps-2.1", "2.1.2", "Estimation and decision of production volume", 20),
  task("ps-2.1.3", "ps-2.1", "2.1.3", "Proposition concerning limits of investments", 30),
  task("ps-2.1.4", "ps-2.1", "2.1.4", "Proposition concerning production site", 40),
  task("ps-2.1.5", "ps-2.1", "2.1.5", "Proposition of carry-over of process and equipment", 50),
  task("ps-2.1.6", "ps-2.1", "2.1.6", "Definition of warranty rules and beginning time", 60),
  task("ps-2.1.7", "ps-2.1", "2.1.7", "Definition of warranty rules for PS-manufacturing supplier", 70),
  task("ps-2.1.8", "ps-2.1", "2.1.8", "Fixing of maintenance targets", 80),
  task("ps-2.1.9", "ps-2.1", "2.1.9", "Idea for next car model and next production system", 90),
  task("ps-2.1.10", "ps-2.1", "2.1.10", "Definition of target costs", 100),
  task("ps-2.1.11", "ps-2.1", "2.1.11", "Proposition concerning the degree of automation", 110),
  task("ps-2.1.12", "ps-2.1", "2.1.12", "Working times (shifts)", 120),
  task("ps-2.1.13", "ps-2.1", "2.1.13", "Quality and reliability targets for the PS", 130),
  task("ps-2.1.14", "ps-2.1", "2.1.14", "Proposition concerning production capacity required", 140),
  task("ps-2.1.15", "ps-2.1", "2.1.15", "Proposition of technical innovations", 150),
  task("ps-2.1.16", "ps-2.1", "2.1.16", "Definition of flexibility and distribution law", 160),
  task("ps-2.1.17", "ps-2.1", "2.1.17", "Proposition concerning manufacturing make of car part", 170),
  task("ps-2.1.18", "ps-2.1", "2.1.18", "Assembly sequence for preliminary prototypes", 180),
  task("ps-2.1.19", "ps-2.1", "2.1.19", "Proposition and fixing of the project time schedule", 190),
  task("ps-2.1.20", "ps-2.1", "2.1.20", "Organisation of information flow and SE-team work", 200),
  task("ps-2.1.21", "ps-2.1", "2.1.21", "Financial check of propositions and investments", 210),

  section("ps-2.2", productionSystemProjectId, "Section 2.2", "Realisation of raw concept", 20),
  task("ps-2.2.1", "ps-2.2", "2.2.1", "Alternative solutions for assembly process", 10),
  task("ps-2.2.2", "ps-2.2", "2.2.2", "Definition of production system interfaces", 20),
] as CommunigramProjectViewLine[];

export const sicpariProductView: CommunigramProjectView = {
  project: {
    id: productProjectId,
    shortName: "Product",
    name: "Product (car part)",
    status: "SICPARI excerpt",
    trafficLight: "gray",
  },
  lines: productRows,
  columns: columnsFromLabels("p-col", productColumns),
  markers: markersForRows(productRows, productProjectId, "p-col", productColumns.length, 7),
  relationships: productRelationships(),
  documentCount: 1,
  relationshipCount: productRelationships().length,
  requirementCount: productRows.length,
};

export const sicpariProductionSystemView: CommunigramProjectView = {
  project: {
    id: productionSystemProjectId,
    shortName: "PS",
    name: "Production System (PS)",
    status: "SICPARI excerpt",
    trafficLight: "gray",
  },
  lines: productionSystemRows,
  columns: columnsFromLabels("ps-col", productionSystemColumns),
  markers: markersForRows(productionSystemRows, productionSystemProjectId, "ps-col", productionSystemColumns.length, 3),
  relationships: productionSystemRelationships(),
  documentCount: 1,
  relationshipCount: productionSystemRelationships().length,
  requirementCount: productionSystemRows.length,
};

export const sicpariCrossLinks: BackToBackCrossLink[] = [
  cross("p-1.0.5", "ps-2.1.1", "primary", "secondary"),
  cross("p-1.0.6", "ps-2.1.2", "primary", "secondary"),
  cross("p-1.0.7", "ps-2.1.15", "primary", "secondary"),
  cross("p-1.1.1", "ps-2.1.4", "primary", "secondary"),
  cross("p-1.1.4", "ps-2.1.10", "primary", "secondary"),
  cross("p-1.1.5", "ps-2.1.16", "primary", "secondary"),
  cross("p-1.1.8", "ps-2.1.14", "primary", "secondary"),
  cross("p-1.1.10", "ps-2.1.13", "primary", "secondary"),
  cross("p-1.1.12", "ps-2.1.20", "primary", "secondary"),
  cross("p-1.2.1", "ps-2.1.5", "primary", "secondary"),
  cross("p-1.2.2", "ps-2.1.11", "primary", "secondary"),
  cross("p-1.2.6", "ps-2.1.18", "primary", "secondary"),
  cross("p-1.2.7", "ps-2.2.1", "primary", "secondary"),
  cross("ps-2.1.21", "p-1.2.11", "secondary", "primary"),
  cross("ps-2.1.19", "p-1.0.5", "secondary", "primary"),
];

function columnsFromLabels(prefix: string, labels: readonly string[]): CommunigramProjectViewColumn[] {
  return labels.map((label, index) => ({
    id: `${prefix}-${slug(label)}`,
    type: "resource",
    label,
    parentId: "",
    sequenceNumber: (index + 1) * 10,
  }));
}

function section(id: string, parentId: string, shortName: string, name: string, sequenceNumber: number): CommunigramProjectViewLine {
  return line("wbs", id, parentId, shortName, name, sequenceNumber, false, 2);
}

function task(
  id: string,
  parentId: string,
  shortName: string,
  name: string,
  sequenceNumber: number,
  milestone = false,
): CommunigramProjectViewLine {
  return line("task", id, parentId, shortName, name, sequenceNumber, milestone, milestone ? 0 : 3 + (sequenceNumber % 4));
}

function line(
  type: "wbs" | "task",
  id: string,
  parentId: string,
  shortName: string,
  name: string,
  sequenceNumber: number,
  milestone: boolean,
  duration: number,
): CommunigramProjectViewLine {
  return {
    type,
    id,
    parentId,
    shortName,
    name,
    status: "Open",
    trafficLight: "",
    deliverable: name,
    requirement: "",
    duration,
    critical: milestone || sequenceNumber % 30 === 0,
    milestone,
    sequenceNumber,
  };
}

function markersForRows(
  rows: readonly CommunigramProjectViewLine[],
  projectId: string,
  columnPrefix: string,
  columnCount: number,
  offset: number,
): CommunigramProjectViewMarker[] {
  const markers: CommunigramProjectViewMarker[] = [
    { rowId: projectId, columnId: columnId(columnPrefix, offset, columnCount), kind: "WBS_OWNER" },
  ];

  rows.forEach((row, index) => {
    const ownerColumn = columnId(columnPrefix, index + offset, columnCount);
    const kind: CommunigramMarkerKind = row.type === "wbs" ? "WBS_OWNER" : row.milestone ? "MILESTONE_OWNER" : "RESPONSIBLE";
    markers.push({ rowId: row.id, columnId: ownerColumn, kind });
    if (row.type === "task") {
      markers.push({ rowId: row.id, columnId: columnId(columnPrefix, index + offset + 2, columnCount), kind: "PARTICIPANT" });
      if (index % 3 === 0) {
        markers.push({ rowId: row.id, columnId: columnId(columnPrefix, index + offset + 5, columnCount), kind: "INFORMED" });
      }
    }
  });
  return markers;
}

function productRelationships(): CommunigramProjectViewRelationship[] {
  return relationships([
    ["p-1.0.1", "p-1.0.2"],
    ["p-1.0.2", "p-1.0.5"],
    ["p-1.0.5", "p-1.1.1"],
    ["p-1.0.5", "p-1.1.4"],
    ["p-1.0.7", "p-1.1.6"],
    ["p-1.0.8", "p-1.1.1"],
    ["p-1.0.9", "p-1.1.3"],
    ["p-1.1.1", "p-1.1.4"],
    ["p-1.1.2", "p-1.1.8"],
    ["p-1.1.4", "p-1.1.10"],
    ["p-1.1.5", "p-1.2.3"],
    ["p-1.1.6", "p-1.2.1"],
    ["p-1.1.8", "p-1.2.4"],
    ["p-1.1.10", "p-1.2.8"],
    ["p-1.1.11", "p-1.2.9"],
    ["p-1.1.12", "p-1.2.1"],
    ["p-1.2.1", "p-1.2.2"],
    ["p-1.2.2", "p-1.2.6"],
    ["p-1.2.3", "p-1.2.7"],
    ["p-1.2.6", "p-1.2.8"],
    ["p-1.2.8", "p-1.2.9"],
    ["p-1.2.9", "p-1.2.11"],
  ]);
}

function productionSystemRelationships(): CommunigramProjectViewRelationship[] {
  return relationships([
    ["ps-2.1.1", "ps-2.1.3"],
    ["ps-2.1.2", "ps-2.1.14"],
    ["ps-2.1.3", "ps-2.1.21"],
    ["ps-2.1.4", "ps-2.1.5"],
    ["ps-2.1.5", "ps-2.1.18"],
    ["ps-2.1.6", "ps-2.1.7"],
    ["ps-2.1.8", "ps-2.1.11"],
    ["ps-2.1.10", "ps-2.1.21"],
    ["ps-2.1.11", "ps-2.1.16"],
    ["ps-2.1.13", "ps-2.1.14"],
    ["ps-2.1.15", "ps-2.2.1"],
    ["ps-2.1.16", "ps-2.1.17"],
    ["ps-2.1.18", "ps-2.2.1"],
    ["ps-2.1.19", "ps-2.1.20"],
    ["ps-2.1.20", "ps-2.1.21"],
    ["ps-2.2.1", "ps-2.2.2"],
  ]);
}

function relationships(pairs: readonly (readonly [string, string])[]): CommunigramProjectViewRelationship[] {
  return pairs.map(([predecessorId, successorId], index) => ({
    id: `sicpari-rel-${index + 1}-${predecessorId}-to-${successorId}`,
    predecessorId,
    successorId,
  }));
}

function cross(
  fromRowId: string,
  toRowId: string,
  fromSide: "primary" | "secondary",
  toSide: "primary" | "secondary",
): BackToBackCrossLink {
  return {
    from: { rowId: fromRowId, side: fromSide },
    id: `sicpari-cross-${fromSide}-${fromRowId}-to-${toSide}-${toRowId}`,
    to: { rowId: toRowId, side: toSide },
  };
}

function columnId(prefix: string, index: number, length: number): string {
  const labels = prefix === "p-col" ? productColumns : productionSystemColumns;
  return `${prefix}-${slug(labels[((index % length) + length) % length])}`;
}

function slug(label: string): string {
  return label.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
