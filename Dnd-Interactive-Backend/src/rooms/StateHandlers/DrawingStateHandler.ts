import { Client } from "colyseus";
import { softAuthenticate, ValidateAllInputs, ValidationInputType } from "../../Util/Utils";
import { logger } from "../../logger/logger";
import {
  ArcDrawing,
  BeamDrawing,
  CircleDrawing,
  CubeDrawing,
  LineDrawing,
} from "../../shared/DrawingInterface";
import { Player } from "../../shared/Player";
import { mLatLng } from "../../shared/PositionInterface";
import { StateHandlerRoom } from "../StateHandlerRoom";

const MAX_DRAWINGS_ALLOWED: number = +(process.env.MAX_DRAWINGS_ALLOWED ?? 10);
const MAX_POINTS_IN_LINE: number = +(process.env.MAX_POINTS_IN_LINE ?? 3000);

export function RegisterDrawingStateHandler(room: StateHandlerRoom): void {
  room.onMessage("addDrawings", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Adding Drawing");
    try {
      const inputList: ValidationInputType[] = [
        {
          name: "points",
          type: "array",
          PostProcess: (val: mLatLng[]): mLatLng[] => {
            if (val.length <= MAX_POINTS_IN_LINE) {
              return val;
            }
            logger.info(
              { reqLength: val.length, max: MAX_POINTS_IN_LINE },
              "Line contained too much data",
            );
            return val.slice(val.length - MAX_POINTS_IN_LINE);
          },
        },
      ];
      const validateParams: {
        points: mLatLng[];
      } = ValidateAllInputs(data, inputList);

      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player is not found within the Room");
        return;
      }

      const newLinePoints: mLatLng[] = validateParams.points.map(
        (val: { lat: number; lng: number }): mLatLng => {
          return new mLatLng(+val.lat, +val.lng);
        },
      );

      const lineDrawing: LineDrawing = new LineDrawing(newLinePoints);

      player.drawings.push(lineDrawing);

      if (player.drawings.length > MAX_DRAWINGS_ALLOWED) {
        logger.info({ player: player.userId }, "Too Many Drawings, removing oldest.");
        player.drawings.shift();
      }
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });
  room.onMessage("removeDrawing", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Removing Drawing");
    try {
      const inputList: ValidationInputType[] = [
        { name: "playerId", type: "string", PostProcess: undefined },
        { name: "id", type: "string", PostProcess: undefined },
      ];

      const validateParams: { playerId: string; id: string } = ValidateAllInputs(data, inputList);

      if (!softAuthenticate(client.sessionId, validateParams.playerId, room)) {
        logger.warn({ client: client.sessionId }, "Player not authenticated for this action");
        return;
      }

      const player: Player | null = room.state.getPlayerByUserId(validateParams.playerId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player is not found within this ROOM");
        return;
      }

      const foundIndex: number = player.drawings.findIndex((d) => d.id === validateParams.id);
      player.drawings.splice(foundIndex, 1);
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  // Cube Drawings
  room.onMessage("addCube", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Adding Cube");
    try {
      const inputList: ValidationInputType[] = [
        { name: "center", type: "object", PostProcess: undefined },
        { name: "radius", type: "number", PostProcess: undefined },
      ];

      const validateParams: {
        center: mLatLng;
        radius: number;
      } = ValidateAllInputs(data, inputList);

      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player is not found within this room");
        return;
      }

      const center: mLatLng = new mLatLng(+validateParams.center.lat, +validateParams.center.lng);
      const radius: number = validateParams.radius;

      const cube: CubeDrawing = new CubeDrawing(center, radius);
      player.cubeDrawing.push(cube);

      if (player.cubeDrawing.length > MAX_DRAWINGS_ALLOWED) {
        logger.info({ player: player.userId }, "Too Many Cubes, removing oldest.");
        player.cubeDrawing.shift();
      }
    } catch (error) {
      logger.error({ err: error }, "Unexpected error");
    }
  });

  room.onMessage("removeCube", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Remove Cube");
    try {
      const inputList: ValidationInputType[] = [
        { name: "playerId", type: "string", PostProcess: undefined },
        { name: "id", type: "string", PostProcess: undefined },
      ];

      const validateParams: { playerId: string; id: string } = ValidateAllInputs(data, inputList);

      if (!softAuthenticate(client.sessionId, validateParams.playerId, room)) {
        logger.warn({ client: client.sessionId }, "Client not authenticated for this action");
        return;
      }

      const player: Player | null = room.state.getPlayerByUserId(validateParams.playerId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player is not found within this Room");
        return;
      }
      const foundIndex: number = player.cubeDrawing.findIndex((d) => d.id === validateParams.id);
      player.cubeDrawing.splice(foundIndex, 1);
    } catch (error) {
      logger.error({ err: error }, "Unexpected error");
    }
  });

  // Circle Drawings
  room.onMessage("addCircle", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Add Circle");
    try {
      const inputList: ValidationInputType[] = [
        { name: "center", type: "object", PostProcess: undefined },
        { name: "radius", type: "number", PostProcess: undefined },
      ];

      const validateParams: {
        center: mLatLng;
        radius: number;
      } = ValidateAllInputs(data, inputList);

      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player not found within Room");
        return;
      }

      const center: mLatLng = new mLatLng(+validateParams.center.lat, +validateParams.center.lng);
      const radius: number = validateParams.radius;

      const circle: CircleDrawing = new CircleDrawing(center, radius);
      player.circleDrawing.push(circle);

      if (player.circleDrawing.length > MAX_DRAWINGS_ALLOWED) {
        logger.info({ player: player.userId }, "Too Many Circles, removing oldest.");
        player.circleDrawing.shift();
      }
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  room.onMessage("removeCircle", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Remove Circle");
    try {
      const inputList: ValidationInputType[] = [
        { name: "playerId", type: "string", PostProcess: undefined },
        { name: "id", type: "string", PostProcess: undefined },
      ];

      const validateParams: { playerId: string; id: string } = ValidateAllInputs(data, inputList);

      if (!softAuthenticate(client.sessionId, validateParams.playerId, room)) {
        logger.warn({ client: client.sessionId }, "Client is not authenticated for this action");
        return;
      }

      const player: Player | null = room.state.getPlayerByUserId(validateParams.playerId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player not found within Room");
        return;
      }

      const foundIndex: number = player.circleDrawing.findIndex((d) => d.id === validateParams.id);
      player.circleDrawing.splice(foundIndex, 1);
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  // Arc Drawings
  room.onMessage("addArc", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Add Arc");
    try {
      const inputList: ValidationInputType[] = [
        { name: "center", type: "object", PostProcess: undefined },
        { name: "toLocation", type: "object", PostProcess: undefined },
        { name: "angle", type: "number", PostProcess: undefined },
      ];

      const validateParams: {
        center: mLatLng;
        toLocation: mLatLng;
        angle: number;
      } = ValidateAllInputs(data, inputList);

      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Client not found within Room");
        return;
      }

      const center: mLatLng = new mLatLng(+validateParams.center.lat, +validateParams.center.lng);
      const toLocation: mLatLng = new mLatLng(
        +validateParams.toLocation.lat,
        +validateParams.toLocation.lng,
      );
      const angle: number = validateParams.angle;

      const arc: ArcDrawing = new ArcDrawing(center, toLocation, angle);
      player.arcDrawing.push(arc);

      if (player.arcDrawing.length > MAX_DRAWINGS_ALLOWED) {
        logger.info({ player: player.userId }, "Too Many Arcs, removing oldest.");
        player.arcDrawing.shift();
      }
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  room.onMessage("removeArc", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Remove Arc");
    try {
      const inputList: ValidationInputType[] = [
        { name: "playerId", type: "string", PostProcess: undefined },
        { name: "id", type: "string", PostProcess: undefined },
      ];

      const validateParams: { playerId: string; id: string } = ValidateAllInputs(data, inputList);

      if (!softAuthenticate(client.sessionId, validateParams.playerId, room)) {
        logger.warn({ client: client.sessionId }, "Client is not authenticated for this action");
        return;
      }

      const player: Player | null = room.state.getPlayerByUserId(validateParams.playerId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Client not found within Room");
        return;
      }

      const foundIndex: number = player.arcDrawing.findIndex((d) => d.id === validateParams.id);
      player.arcDrawing.splice(foundIndex, 1);
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  // Beam Drawings
  room.onMessage("addBeam", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Add Beam");
    try {
      const inputList: ValidationInputType[] = [
        { name: "start", type: "object", PostProcess: undefined },
        { name: "end", type: "object", PostProcess: undefined },
        { name: "width", type: "number", PostProcess: undefined },
      ];

      const validateParams: {
        start: mLatLng;
        end: mLatLng;
        width: number;
      } = ValidateAllInputs(data, inputList);

      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player is not found within Room");
        return;
      }

      const start: mLatLng = new mLatLng(+validateParams.start.lat, +validateParams.start.lng);
      const end: mLatLng = new mLatLng(+validateParams.end.lat, +validateParams.end.lng);
      const width: number = validateParams.width;

      const beam: BeamDrawing = new BeamDrawing(start, end, width);
      player.beamDrawing.push(beam);

      if (player.beamDrawing.length > MAX_DRAWINGS_ALLOWED) {
        logger.info({ player: player.userId }, "Too Many Beams, removing oldest.");
        player.beamDrawing.shift();
      }
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  room.onMessage("removeBeam", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId }, "Remove Beam");
    try {
      const inputList: ValidationInputType[] = [
        { name: "playerId", type: "string", PostProcess: undefined },
        { name: "id", type: "string", PostProcess: undefined },
      ];

      const validateParams: { playerId: string; id: string } = ValidateAllInputs(data, inputList);

      if (!softAuthenticate(client.sessionId, validateParams.playerId, room)) {
        logger.warn({ client: client.sessionId }, "Client is not authenticated for this action");
        return;
      }

      const player: Player | null = room.state.getPlayerByUserId(validateParams.playerId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Client is not found within Room");
        return;
      }

      const foundIndex: number = player.beamDrawing.findIndex((d) => d.id === validateParams.id);
      player.beamDrawing.splice(foundIndex, 1);
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });
}
