import { Schema, type } from "@colyseus/schema";
import { mLatLng } from "./PositionInterface";

export class LineDrawing extends Schema {
  @type("string")
  readonly id: string;

  @type([mLatLng])
  points: mLatLng[];

  constructor(points: mLatLng[]) {
    super();
    this.id = crypto.randomUUID().toString();
    this.points = points;
  }
}

export class CubeDrawing extends Schema {
  @type("string")
  readonly id: string;

  @type(mLatLng)
  center: mLatLng;

  @type("number")
  radius: number;

  constructor(center: mLatLng, radius: number) {
    super();
    this.id = crypto.randomUUID().toString();
    this.center = center;
    this.radius = radius;
  }
}

export class CircleDrawing extends Schema {
  @type("string")
  readonly id: string;

  @type(mLatLng)
  center: mLatLng;

  @type("number")
  radius: number;

  constructor(center: mLatLng, radius: number) {
    super();
    this.id = crypto.randomUUID().toString();
    this.center = center;
    this.radius = radius;
  }
}

export class ArcDrawing extends Schema {
  @type("string")
  readonly id: string;

  @type(mLatLng)
  center: mLatLng;

  @type(mLatLng)
  toLocation: mLatLng;

  @type("number")
  angle: number;

  constructor(center: mLatLng, toLocation: mLatLng, angle: number) {
    super();
    this.id = crypto.randomUUID().toString();
    this.center = center;
    this.toLocation = toLocation;
    this.angle = angle;
  }
}

export class BeamDrawing extends Schema {
  @type("string")
  readonly id: string;

  @type(mLatLng)
  start: mLatLng;

  @type(mLatLng)
  end: mLatLng;

  @type("number")
  width: number;

  constructor(start: mLatLng, end: mLatLng, width: number) {
    super();
    this.id = crypto.randomUUID().toString();
    this.start = start;
    this.end = end;
    this.width = width;
  }
}
