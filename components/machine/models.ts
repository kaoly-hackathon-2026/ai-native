import { Builder, type MachineModel, type Palette } from "./kit";

/**
 * The machines Brévane looks after, drawn from simple shapes: one model per type of the equipment list.
 * They are illustrations of a type, not of a brand's exact model. Sizes are in metres.
 */

function iceMachine(b: Builder) {
  b.feet(0.72, 0.62, 0.12);
  // Storage bin, with its sloped door over a bay of ice.
  b.box([0.72, 0.52, 0.62], [0, 0.38, 0], "white", { r: 0.035 });
  b.box([0.58, 0.3, 0.02], [0, 0.44, 0.312], "frost", { bare: true, r: 0.02 });
  const cubes: [number, number, number][] = [[-0.2, 0.36, 0], [-0.1, 0.35, 0.01], [0.01, 0.36, 0], [0.12, 0.35, 0.01], [0.21, 0.36, 0], [-0.15, 0.43, 0], [-0.03, 0.44, 0.005], [0.08, 0.43, 0], [0.17, 0.44, 0.005], [-0.08, 0.51, 0], [0.04, 0.5, 0]];
  for (const [x, y, z] of cubes) b.box([0.075, 0.075, 0.075], [x, y, 0.352 + z], "ice", { r: 0.016, turn: [0.2 * Math.sin(x * 40), 0.5 * Math.cos(y * 31), 0.3 * Math.sin(y * 17)] });
  b.box([0.62, 0.36, 0.018], [0, 0.45, 0.405], "glass", { turn: [-0.2, 0, 0], r: 0.008 });
  b.box([0.62, 0.035, 0.03], [0, 0.275, 0.44], "steel", { r: 0.012 });
  b.rod(0.014, 0.36, [0, 0.335, 0.447], "ink", "x");
  // Ice-making head: grille on the left, controls on the right.
  b.box([0.72, 0.48, 0.62], [0, 0.892, 0], "white", { r: 0.035 });
  b.box([0.74, 0.03, 0.64], [0, 1.146, 0], "steel", { r: 0.012 });
  b.box([0.4, 0.34, 0.012], [-0.13, 0.9, 0.308], "snow", { bare: true, r: 0.02 });
  b.slats(7, 0.34, 1.02, 0.04, 0.317, -0.13);
  b.box([0.17, 0.24, 0.016], [0.24, 0.9, 0.31], "ink", { bare: true, r: 0.02 });
  b.box([0.11, 0.055, 0.01], [0.24, 0.955, 0.321], "accent", { bare: true, r: 0.006 });
  for (const x of [0.205, 0.275]) b.rod(0.014, 0.02, [x, 0.865, 0.318], "white", "z", { bare: true });
  b.rod(0.008, 0.012, [0.24, 0.815, 0.318], "green", "z", { bare: true });
  // Water in, water out.
  b.rod(0.016, 0.62, [0.24, 0.45, -0.335], "steel");
  b.box([0.16, 0.11, 0.07], [-0.18, 0.22, -0.34], "slate", { r: 0.02 });
  b.box([0.012, 0.09, 0.14], [0.362, 0.76, 0.08], "frost", { bare: true, r: 0.004 });
  b.pin("front", [0, 0.47, 0.41]);
  b.pin("tech", [-0.13, 0.92, 0.32]);
  b.pin("plate", [0.37, 0.76, 0.08]);
  b.pin("base", [-0.29, 0.06, 0.24]);
}

function cabinet(b: Builder, { doors = 1, chiller = false }: { doors?: 1 | 2; chiller?: boolean } = {}) {
  const width = chiller ? 0.82 : 0.72;
  const tall = chiller ? 1.26 : 1.6;
  b.feet(width, 0.8, 0.12, "steel");
  b.box([width, tall, 0.8], [0, 0.12 + tall / 2, 0], "white", { r: 0.035 });
  const head = 0.12 + tall + 0.012;
  b.box([width, 0.3, 0.8], [0, head + 0.15, 0], "white", { r: 0.035 });
  const doorHeight = (tall - 0.08 - (doors - 1) * 0.03) / doors;
  for (let i = 0; i < doors; i++) {
    const y = 0.16 + doorHeight / 2 + i * (doorHeight + 0.03);
    b.box([width - 0.06, doorHeight, 0.05], [0, y, 0.42], "snow", { r: 0.03 });
    if (chiller) b.rod(0.016, width - 0.22, [0, y + doorHeight / 2 - 0.14, 0.475], "ink", "x");
    else b.rod(0.015, Math.min(0.46, doorHeight - 0.2), [-width / 2 + 0.11, y, 0.472], "ink");
    for (const dy of [-1, 1]) b.box([0.03, 0.07, 0.03], [width / 2 - 0.035, y + dy * (doorHeight / 2 - 0.1), 0.447], "steel", { r: 0.01 });
  }
  if (chiller) {
    b.box([width - 0.1, 0.2, 0.016], [0, head + 0.15, 0.403], "ink", { bare: true, r: 0.03 });
    b.box([0.3, 0.09, 0.01], [-0.14, head + 0.15, 0.413], "accent", { bare: true, r: 0.012 });
    b.ring(0.05, 0.012, [0.2, head + 0.15, 0.414], "steel");
    b.rod(0.03, 0.02, [0.2, head + 0.15, 0.414], "white", "z", { bare: true });
  } else {
    b.slats(5, 0.36, head + 0.23, 0.04, 0.406, -0.13);
    b.box([0.19, 0.11, 0.014], [0.22, head + 0.15, 0.402], "ink", { bare: true, r: 0.02 });
    b.box([0.12, 0.05, 0.01], [0.22, head + 0.16, 0.411], "accent", { bare: true, r: 0.006 });
  }
  b.box([0.012, 0.1, 0.16], [width / 2 + 0.002, 0.12 + tall * 0.72, 0.1], "frost", { bare: true, r: 0.004 });
  b.pin("front", [0, 0.12 + tall * 0.55, 0.45]);
  b.pin("tech", [chiller ? -0.14 : -0.13, head + 0.15, 0.41]);
  b.pin("plate", [width / 2 + 0.01, 0.12 + tall * 0.72, 0.1]);
  b.pin("base", [-width / 2 + 0.07, 0.06, 0.33]);
}

function display(b: Builder) {
  b.feet(1.5, 0.8, 0.1, "ink", 0.03);
  b.box([1.5, 0.6, 0.8], [0, 0.4, 0], "white", { r: 0.04 });
  b.box([1.0, 0.4, 0.016], [0.2, 0.4, 0.402], "snow", { bare: true, r: 0.03 });
  b.slats(6, 0.3, 0.52, 0.045, 0.406, -0.52);
  b.box([1.54, 0.04, 0.84], [0, 0.72, 0], "steel", { r: 0.015 });
  // The case: white back and top, glass everywhere else.
  b.box([1.5, 0.62, 0.04], [0, 1.05, -0.38], "white", { r: 0.015 });
  b.box([1.5, 0.04, 0.52], [0, 1.37, -0.14], "white", { r: 0.015 });
  b.box([1.4, 0.014, 0.36], [0, 1.03, -0.17], "glass", { r: 0.004 });
  const cakes: [number, number, "coral" | "yellow" | "green" | "white"][] = [[-0.52, 0.09, "coral"], [-0.26, 0.075, "white"], [0, 0.09, "yellow"], [0.27, 0.075, "green"], [0.52, 0.09, "white"]];
  for (const [x, radius, paint] of cakes) {
    b.rod(radius + 0.025, 0.012, [x, 0.748, 0.02], "snow");
    b.rod(radius, 0.07, [x, 0.79, 0.02], paint);
  }
  for (const [x, paint] of [[-0.42, "yellow"], [-0.14, "coral"], [0.14, "white"], [0.42, "green"]] as const) b.box([0.16, 0.07, 0.12], [x, 1.075, -0.17], paint, { r: 0.025 });
  b.box([1.46, 0.68, 0.016], [0, 1.045, 0.235], "glass", { turn: [-0.31, 0, 0], r: 0.006 });
  for (const x of [-0.735, 0.735]) b.box([0.016, 0.6, 0.6], [x, 1.045, -0.08], "glass", { r: 0.006 });
  b.box([1.5, 0.03, 0.03], [0, 0.745, 0.345], "steel", { r: 0.01 });
  b.box([1.5, 0.03, 0.03], [0, 1.365, 0.125], "steel", { r: 0.01 });
  b.box([0.012, 0.09, 0.14], [0.752, 0.5, 0.1], "frost", { bare: true, r: 0.004 });
  b.pin("front", [0, 1.02, 0.25]);
  b.pin("tech", [-0.52, 0.4, 0.41]);
  b.pin("plate", [0.76, 0.5, 0.1]);
  b.pin("base", [0.62, 0.05, 0.3]);
}

function coldRoom(b: Builder, { freezer = false }: { freezer?: boolean } = {}) {
  b.box([2, 2.2, 1.7], [0, 1.1, 0], "white", { r: 0.04 });
  for (const x of [0.12, 0.62]) b.box([0.008, 2.12, 0.008], [x, 1.1, 0.852], "slate", { bare: true, r: 0.003 });
  for (const z of [-0.28, 0.28]) b.box([0.008, 2.12, 0.008], [1.002, 1.1, z], "slate", { bare: true, r: 0.003 });
  // The door, its lever and its hinges.
  b.box([0.92, 1.92, 0.03], [-0.42, 1, 0.856], "frost", { bare: true, r: 0.03 });
  b.box([0.84, 1.84, freezer ? 0.11 : 0.08], [-0.42, 1, 0.89], "snow", { r: 0.035 });
  const face = freezer ? 0.95 : 0.935;
  b.box([0.06, 0.34, 0.05], [-0.1, 1.05, face + 0.02], "ink", { r: 0.02 });
  b.rod(0.035, 0.05, [-0.1, 1.19, face + 0.01], "steel", "z");
  for (const y of [0.45, 1.55]) b.box([0.07, 0.16, 0.05], [-0.855, y, 0.9], "steel", { r: 0.015 });
  b.box([0.96, 0.03, 0.14], [-0.42, 0.015, 0.9], "steel", { r: 0.01 });
  if (freezer) {
    b.box([0.84, 0.05, 0.012], [-0.42, 1.72, 0.952], "accent", { bare: true, r: 0.006 });
    b.ring(0.11, 0.016, [-0.42, 1.38, 0.95], "steel");
    b.rod(0.1, 0.012, [-0.42, 1.38, 0.948], "glass", "z");
  }
  // Controller by the door, and the unit that makes the cold on the roof.
  b.box([0.24, 0.34, 0.04], [0.37, 1.45, 0.865], "ink", { r: 0.025 });
  b.box([0.15, 0.07, 0.01], [0.37, 1.52, 0.888], "accent", { bare: true, r: 0.008 });
  for (const x of [0.33, 0.41]) b.rod(0.014, 0.012, [x, 1.39, 0.888], "white", "z", { bare: true });
  b.box([0.9, 0.36, 0.62], [0.42, 2.39, 0.18], "steel", { r: 0.035 });
  b.rod(0.14, 0.012, [0.24, 2.39, 0.493], "frost", "z", { bare: true });
  b.ring(0.14, 0.014, [0.24, 2.39, 0.498], "ink");
  b.ring(0.075, 0.008, [0.24, 2.39, 0.498], "slate");
  b.rod(0.03, 0.02, [0.24, 2.39, 0.498], "ink", "z", { bare: true });
  b.slats(5, 0.3, 2.47, 0.04, 0.494, 0.64);
  if (freezer) b.box([0.5, 0.3, 0.5], [-0.5, 2.36, 0.1], "steel", { r: 0.035 });
  b.rod(0.018, 0.5, [0.9, 2.3, 0.18], "coral", "x");
  b.pin("front", [-0.42, 1.25, face]);
  b.pin("tech", [0.24, 2.39, 0.5]);
  b.pin("plate", [0.37, 1.45, 0.89]);
  b.pin("base", [-0.9, 0.04, 0.86]);
}

function prepTable(b: Builder) {
  b.feet(1.4, 0.7, 0.14, "steel", 0.024);
  b.box([1.4, 0.68, 0.7], [0, 0.48, 0], "white", { r: 0.035 });
  b.box([1.46, 0.04, 0.76], [0, 0.842, 0], "steel", { r: 0.015 });
  b.box([0.28, 0.56, 0.012], [-0.53, 0.48, 0.352], "snow", { bare: true, r: 0.02 });
  b.slats(7, 0.22, 0.66, 0.05, 0.358, -0.53);
  for (const x of [-0.11, 0.43]) {
    b.box([0.5, 0.56, 0.045], [x, 0.48, 0.368], "snow", { r: 0.03 });
    b.rod(0.013, 0.3, [x, 0.7, 0.41], "ink", "x");
  }
  b.box([0.07, 0.035, 0.01], [-0.53, 0.76, 0.356], "accent", { bare: true, r: 0.005 });
  // The row of pans at the back, under its glass lid.
  b.box([1.4, 0.15, 0.32], [0, 0.935, -0.19], "white", { r: 0.025 });
  const pans = ["green", "coral", "yellow", "white", "green"] as const;
  pans.forEach((paint, i) => {
    b.box([0.24, 0.02, 0.24], [-0.54 + i * 0.27, 1.008, -0.19], "steel", { bare: true, r: 0.008 });
    b.box([0.2, 0.03, 0.2], [-0.54 + i * 0.27, 1.014, -0.19], paint, { bare: true, r: 0.012 });
  });
  b.box([1.38, 0.016, 0.36], [0, 1.13, -0.2], "glass", { turn: [-0.5, 0, 0], r: 0.006 });
  b.box([0.012, 0.09, 0.14], [0.702, 0.5, 0.08], "frost", { bare: true, r: 0.004 });
  b.pin("front", [0.16, 0.5, 0.4]);
  b.pin("tech", [-0.53, 0.5, 0.36]);
  b.pin("plate", [0.71, 0.5, 0.08]);
  b.pin("base", [0.62, 0.07, 0.27]);
}

function dishwasher(b: Builder) {
  b.feet(0.66, 0.72, 0.14, "steel", 0.024);
  b.box([0.66, 0.72, 0.72], [0, 0.5, 0], "white", { r: 0.035 });
  b.box([0.56, 0.46, 0.02], [0, 0.44, 0.362], "snow", { r: 0.03 });
  b.box([0.6, 0.09, 0.016], [0, 0.79, 0.362], "ink", { bare: true, r: 0.03 });
  b.box([0.11, 0.045, 0.01], [-0.19, 0.79, 0.372], "accent", { bare: true, r: 0.006 });
  for (const x of [0.02, 0.1, 0.18]) b.rod(0.014, 0.014, [x, 0.79, 0.372], x === 0.18 ? "green" : "white", "z", { bare: true });
  b.box([0.72, 0.035, 0.78], [0, 0.878, 0], "steel", { r: 0.014 });
  // The rack, plates standing in it.
  b.box([0.54, 0.035, 0.54], [0, 0.915, 0], "frost", { r: 0.012 });
  for (let i = 0; i < 7; i++) b.rod(0.115, 0.012, [-0.2 + i * 0.066, 1.035, 0.02], "white", "x", { turn: [0, 0, Math.PI / 2 - 0.16] });
  // The hood, lifted, on its two columns, with the bar that pulls it down.
  for (const x of [-0.3, 0.3]) b.box([0.05, 0.9, 0.05], [x, 1.33, -0.345], "steel", { r: 0.012 });
  b.box([0.66, 0.5, 0.7], [0, 1.52, 0.005], "white", { r: 0.04 });
  b.box([0.66, 0.03, 0.7], [0, 1.275, 0.005], "steel", { bare: true, r: 0.012 });
  b.rod(0.017, 0.8, [0, 1.36, 0.47], "ink", "x");
  for (const x of [-0.385, 0.385]) {
    b.rod(0.017, 0.24, [x, 1.36, 0.36], "ink", "z");
    b.box([0.05, 0.06, 0.06], [x - Math.sign(x) * 0.03, 1.36, 0.25], "steel", { r: 0.012 });
  }
  b.box([0.012, 0.09, 0.14], [0.332, 0.6, 0.08], "frost", { bare: true, r: 0.004 });
  b.pin("front", [0, 0.48, 0.375]);
  b.pin("tech", [0, 1.52, 0.36]);
  b.pin("plate", [0.34, 0.6, 0.08]);
  b.pin("base", [-0.26, 0.07, 0.29]);
}

function combiOven(b: Builder) {
  // An open stand with rails for trays.
  for (const x of [-0.41, 0.41]) for (const z of [-0.34, 0.34]) b.box([0.045, 0.7, 0.045], [x, 0.35, z], "steel", { r: 0.012 });
  for (const y of [0.2, 0.42]) for (const x of [-0.41, 0.41]) b.box([0.02, 0.025, 0.66], [x, y, 0], "steel", { bare: true, r: 0.006 });
  b.box([0.84, 0.02, 0.68], [0, 0.2, 0], "frost", { r: 0.008 });
  b.box([0.9, 0.86, 0.8], [0, 1.135, 0], "white", { r: 0.045 });
  // The door and its dark glass.
  b.box([0.62, 0.76, 0.05], [-0.115, 1.135, 0.42], "snow", { r: 0.04 });
  b.box([0.46, 0.56, 0.02], [-0.13, 1.15, 0.444], "ink", { bare: true, r: 0.05 });
  b.box([0.36, 0.012, 0.01], [-0.13, 1.05, 0.456], "slate", { bare: true, r: 0.004 });
  b.box([0.36, 0.012, 0.01], [-0.13, 1.2, 0.456], "slate", { bare: true, r: 0.004 });
  b.rod(0.019, 0.62, [0.165, 1.135, 0.49], "steel");
  for (const y of [0.87, 1.4]) b.box([0.035, 0.035, 0.05], [0.165, y, 0.465], "steel", { bare: true, r: 0.01 });
  b.box([0.66, 0.025, 0.09], [-0.115, 0.722, 0.44], "steel", { r: 0.01 });
  // The control column: a touch screen and one dial.
  b.box([0.2, 0.76, 0.02], [0.325, 1.135, 0.404], "ink", { bare: true, r: 0.03 });
  b.box([0.14, 0.24, 0.012], [0.325, 1.32, 0.413], "accent", { bare: true, r: 0.014 });
  b.ring(0.05, 0.012, [0.325, 1.06, 0.418], "steel");
  b.rod(0.034, 0.03, [0.325, 1.06, 0.42], "white", "z", { bare: true });
  for (const y of [0.93, 0.87]) b.box([0.1, 0.025, 0.01], [0.325, y, 0.414], "slate", { bare: true, r: 0.008 });
  for (const x of [-0.22, 0.12]) b.rod(0.045, 0.07, [x, 1.6, -0.24], "steel");
  b.box([0.012, 0.09, 0.14], [0.452, 0.95, 0.1], "frost", { bare: true, r: 0.004 });
  b.pin("front", [-0.13, 1.18, 0.46]);
  b.pin("tech", [0.325, 1.32, 0.42]);
  b.pin("plate", [0.46, 0.95, 0.1]);
  b.pin("base", [-0.41, 0.2, 0.34]);
}

function condensingUnit(b: Builder) {
  for (const x of [-0.4, 0.4]) b.box([0.1, 0.08, 0.5], [x, 0.04, 0], "ink", { r: 0.02 });
  b.box([1.05, 0.72, 0.46], [0, 0.44, 0], "white", { r: 0.05 });
  b.box([1.09, 0.03, 0.5], [0, 0.812, 0], "steel", { r: 0.012 });
  // The fan behind its guard.
  b.rod(0.27, 0.012, [-0.18, 0.44, 0.226], "frost", "z", { bare: true });
  for (let i = 0; i < 4; i++) b.box([0.2, 0.075, 0.008], [-0.18 + 0.115 * Math.cos((i * Math.PI) / 2 + 0.4), 0.44 + 0.115 * Math.sin((i * Math.PI) / 2 + 0.4), 0.236], "slate", { bare: true, r: 0.003, turn: [0, 0, (i * Math.PI) / 2 + 0.75] });
  b.ring(0.27, 0.016, [-0.18, 0.44, 0.24], "ink");
  b.ring(0.19, 0.007, [-0.18, 0.44, 0.244], "ink");
  b.ring(0.11, 0.007, [-0.18, 0.44, 0.244], "ink");
  for (let i = 0; i < 4; i++) b.box([0.54, 0.01, 0.01], [-0.18, 0.44, 0.246], "ink", { bare: true, r: 0.004, turn: [0, 0, (i * Math.PI) / 4] });
  b.rod(0.05, 0.03, [-0.18, 0.44, 0.25], "ink", "z", { bare: true });
  b.slats(9, 0.26, 0.7, 0.062, 0.236, 0.34);
  // Copper pipes and their valves, on the side.
  for (const y of [0.2, 0.3]) {
    b.rod(0.018, 0.16, [0.59, y, -0.06], "coral", "x");
    b.rod(0.03, 0.04, [0.56, y, -0.06], "steel", "x");
  }
  b.box([0.012, 0.09, 0.14], [0.527, 0.56, -0.02], "frost", { bare: true, r: 0.004 });
  b.pin("front", [-0.18, 0.44, 0.26]);
  b.pin("tech", [0.64, 0.25, -0.06]);
  b.pin("plate", [0.34, 0.45, 0.24]);
  b.pin("base", [-0.4, 0.04, 0.22]);
}

function extractionHood(b: Builder) {
  // The wall it hangs on, then the canopy and its duct.
  b.box([2.1, 2.4, 0.05], [0, 1.2, -0.52], "snow", { r: 0.02 });
  b.box([1.8, 0.42, 0.95], [0, 1.74, 0], "white", { r: 0.04 });
  b.box([1.84, 0.07, 0.99], [0, 1.515, 0], "steel", { r: 0.02 });
  b.box([0.42, 0.5, 0.42], [0, 2.18, -0.2], "steel", { r: 0.03 });
  for (let i = 0; i < 4; i++) {
    const x = -0.63 + i * 0.42;
    b.box([0.36, 0.24, 0.014], [x, 1.76, 0.478], "snow", { bare: true, r: 0.02 });
    b.slats(5, 0.3, 1.84, 0.04, 0.487, x);
  }
  for (const x of [-0.5, 0.5]) b.rod(0.05, 0.012, [x, 1.474, 0.15], "yellow", "y", { bare: true });
  // What it clears the air above: a worktop, for scale.
  b.box([1.7, 0.86, 0.75], [0, 0.43, -0.1], "white", { r: 0.035 });
  b.box([1.74, 0.04, 0.8], [0, 0.88, -0.1], "steel", { r: 0.014 });
  b.box([0.11, 0.045, 0.01], [0.74, 1.74, 0.478], "accent", { bare: true, r: 0.006 });
  b.pin("front", [-0.2, 1.76, 0.49]);
  b.pin("tech", [0, 2.3, 0.01]);
  b.pin("plate", [0.91, 1.74, 0.1]);
  b.pin("base", [-0.75, 1.5, 0.4]);
}

function rangeCooker(b: Builder) {
  b.feet(1, 0.8, 0.12, "steel", 0.026);
  b.box([1, 0.76, 0.8], [0, 0.5, 0], "white", { r: 0.035 });
  b.box([1.03, 0.035, 0.83], [0, 0.897, 0], "steel", { r: 0.014 });
  b.box([1, 0.22, 0.035], [0, 1.02, -0.395], "steel", { r: 0.014 });
  for (const x of [-0.25, 0.25])
    for (const z of [-0.18, 0.2]) {
      b.ring(0.12, 0.014, [x, 0.928, z], "ink", { turn: [Math.PI / 2, 0, 0] });
      b.rod(0.05, 0.02, [x, 0.922, z], "slate", "y", { bare: true });
    }
  // One pot on the stove, because a kitchen is never empty.
  b.rod(0.115, 0.13, [-0.25, 1.01, -0.18], "steel");
  b.rod(0.122, 0.014, [-0.25, 1.082, -0.18], "white", "y");
  b.rod(0.014, 0.12, [-0.42, 1.03, -0.18], "ink", "x");
  b.box([0.96, 0.09, 0.016], [0, 0.82, 0.402], "ink", { bare: true, r: 0.03 });
  for (let i = 0; i < 5; i++) b.rod(0.03, 0.034, [-0.36 + i * 0.18, 0.82, 0.42], i === 4 ? "accent" : "steel", "z");
  b.box([0.9, 0.5, 0.045], [0, 0.46, 0.412], "snow", { r: 0.03 });
  b.box([0.6, 0.22, 0.02], [0, 0.45, 0.433], "ink", { bare: true, r: 0.04 });
  b.rod(0.017, 0.78, [0, 0.66, 0.47], "steel", "x");
  b.box([0.012, 0.09, 0.14], [0.502, 0.5, 0.08], "frost", { bare: true, r: 0.004 });
  b.pin("front", [0, 0.47, 0.445]);
  b.pin("tech", [0.25, 0.93, 0.2]);
  b.pin("plate", [0.51, 0.5, 0.08]);
  b.pin("base", [-0.43, 0.06, 0.33]);
}

/** Keys are the machine types of the equipment list, as the data writes them. */
const MODELS: Record<string, (b: Builder) => void> = {
  "Ice machine": iceMachine,
  "Refrigerated cabinet": (b) => cabinet(b, { doors: 2 }),
  "Blast chiller": (b) => cabinet(b, { chiller: true }),
  "Refrigerated display": display,
  "Cold room": coldRoom,
  "Freezer room": (b) => coldRoom(b, { freezer: true }),
  "Refrigerated prep table": prepTable,
  "Hood dishwasher": dishwasher,
  "Combi oven": combiOven,
  "Condensing unit": condensingUnit,
  "Extraction hood": extractionHood,
  "Range cooker": rangeCooker,
};

export const MODEL_TYPES = Object.keys(MODELS);

/** The model of a machine type, or null when we have not drawn that type: the page then shows no model rather than a wrong one. */
export function buildMachine(type: string, palette: Palette): MachineModel | null {
  const draw = MODELS[type];
  if (!draw) return null;
  const builder = new Builder(palette);
  draw(builder);
  return builder.done();
}
