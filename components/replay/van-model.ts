import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshLambertMaterial, Shape } from "three";

/** A small delivery van, one unit long, nose to the north, wheels on the ground. Geometry is shared by the whole fleet. */
export function makeVanModel(colors: { body: string; glass: string; light: string }): Group {
  const side = new Shape();
  side.moveTo(-0.5, 0.1);
  side.lineTo(-0.5, 0.5);
  side.lineTo(0.2, 0.5);
  side.lineTo(0.38, 0.3);
  side.lineTo(0.5, 0.25);
  side.lineTo(0.5, 0.1);
  side.closePath();

  const body = new MeshLambertMaterial({ color: colors.body, emissive: colors.body, emissiveIntensity: 0.25 });
  const glass = new MeshLambertMaterial({ color: colors.glass });
  const light = new MeshLambertMaterial({ color: colors.light, emissive: colors.light, emissiveIntensity: 0.6 });

  // The side view is drawn lying down, then stood up: length along y, height along z.
  const shell = new Mesh(new ExtrudeGeometry(side, { depth: 0.4, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), body);
  shell.matrixAutoUpdate = false;
  shell.matrix.set(0, 0, 1, -0.2, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);

  const windscreen = new Mesh(new BoxGeometry(0.36, 0.23, 0.02), glass);
  windscreen.position.set(0, 0.305, 0.425);
  windscreen.rotation.x = -Math.atan2(0.2, 0.18);
  const roof = new Mesh(new BoxGeometry(0.26, 0.44, 0.03), light);
  roof.position.set(0, -0.16, 0.535);

  const van = new Group();
  van.add(shell, windscreen, roof);
  const wheel = new CylinderGeometry(0.1, 0.1, 0.07, 16);
  for (const x of [-0.22, 0.22]) {
    for (const y of [-0.3, 0.3]) {
      const mesh = new Mesh(wheel, glass);
      mesh.position.set(x, y, 0.1);
      mesh.rotation.z = Math.PI / 2;
      van.add(mesh);
    }
  }
  return van;
}
