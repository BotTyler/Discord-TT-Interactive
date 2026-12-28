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

  public fromJSON(json: string): void {
    const data: any = JSON.parse(json);
    const points: mLatLng[] = data.points.map((point: { lat: number; lng: number }): mLatLng => {
      return new mLatLng(+point.lat, +point.lng);
    });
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

  public fromJSON(json: string): void {
    const data: any = JSON.parse(json);
    const center: { lat: number; lng: number } = data.center;
    const radius: number = +data.radius;

    this.center = new mLatLng(+center.lat, +center.lng);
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

  public fromJSON(json: string): void {
    const data: any = JSON.parse(json);
    const center: { lat: number; lng: number } = data.center;
    const radius: number = +data.radius;

    this.center = new mLatLng(+center.lat, +center.lng);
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

  public fromJSON(json: string): void {
    const data: any = JSON.parse(json);
    const center: { lat: number; lng: number } = data.center;
    const toLocation: { lat: number; lng: number } = data.toLocation;
    const angle: number = data.angle;

    this.center = new mLatLng(+center.lat, +center.lng);
    this.toLocation = new mLatLng(+toLocation.lat, +toLocation.lng);
    this.angle = +angle;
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

  public fromJSON(json: string): void {
    const data: any = JSON.parse(json);
    const start: { lat: number; lng: number } = data.start;
    const end: { lat: number; lng: number } = data.end;
    const width: number = data.width;

    this.start = new mLatLng(+start.lat, +start.lng);
    this.end = new mLatLng(+end.lat, +end.lng);
    this.width = +width;
  }
}
