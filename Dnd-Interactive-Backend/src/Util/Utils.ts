import { Client } from "colyseus";
import DOMPurify from "dompurify";
import { JSDOM } from "jsdom";
import {
  DRAWING_TYPE,
  DrawingHistoryDAO,
  DrawingHistoryDB,
} from "../Database/Tables/DrawingHistoryDB";
import {
  EnemyMovementHistoryDAO,
  EnemyMovementHistoryDB,
} from "../Database/Tables/EnemyMovementHistoryDB";
import { InitiativeHistoryDAO, InitiativeHistoryDB } from "../Database/Tables/InitiativeHistoryDB";
import {
  PlayerMovementHistoryDAO,
  PlayerMovementHistoryDB,
} from "../Database/Tables/PlayerMovementHistoryDB";
import { SaveHistoryDAO, SaveHistoryDB } from "../Database/Tables/SaveHistoryDB";
import { SummonsHistoryDao, SummonsHistoryDB } from "../Database/Tables/SummonsHistoryDB";
import ValidationException from "../Exception/ValidationException";
import { logger } from "../logger/logger";
import { StateHandlerRoom } from "../rooms/StateHandlerRoom";
import {
  ArcDrawing,
  BeamDrawing,
  CircleDrawing,
  CubeDrawing,
  LineDrawing,
} from "../shared/DrawingInterface";
import { Enemy } from "../shared/Enemy";
import { ExportDataInterface } from "../shared/ExportDataInterface";
import { MARKER_SIZE_CATEGORIES } from "../shared/MarkerOptions";
import { Player } from "../shared/Player";
import { mLatLng } from "../shared/PositionInterface";
import { CharacterStatus } from "../shared/StatusTypes";
import { Summons } from "../shared/Summons";

export const jsdomWindow = new JSDOM("").window;
export const purify = DOMPurify(jsdomWindow);

export function sanitize(message: string): string {
  /*
  var entityMap: { [key: string]: string } = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
    "/": "&#x2F;",
    "`": "&#x60;",
    "=": "&#x3D;",
  };

  const reg = /[&<>"'`=\/]/g;
  return message.replace(reg, (match) => entityMap[match]);
  */
  return purify.sanitize(message);
}
/**
 * Expected type for the validation input method.
 * The type parameter has an optional type NOVERIFY, which will bypass the type check and only make sure the value is present.
 * Some of the more complicated types are "object", "array", these will need to be handled separately.
 */
export type ExpectedTypes =
  "string" | "number" | "boolean" | "bigint" | "object" | "array" | "NOVERIFY";
export type ValidationInputType = {
  name: string;
  type: ExpectedTypes;
  PostProcess: ((val: any) => any) | undefined;
};
/**
 *
 * @param reqInputs The inputs provided by the initial request.
 * @param validInputs The list of inputs that should be included. This object will include the following:
 * - name - The name of the request param.
 * - type - The type of the specific param.
 * - SanitizeFunction - (OPTIONAL) If provided, this will sanitize any inputs.
 *
 * @returns If passed validation, a record of values will be returned that are sanitized, otherwise a runtime error is thrown.
 */
export function ValidateAllInputs(
  reqInputs: Record<string, any>,
  validInputs: ValidationInputType[],
): any {
  logger.trace(
    { reqInputs: reqInputs, validInputs: validInputs },
    "Starting Endpoint Request Validation",
  );
  try {
    const validatedRecord: Record<string, any> = {};
    for (const field of validInputs) {
      const reqValue = reqInputs[field.name];

      // Check to make sure the value is there and of the right type
      if (reqValue == null) {
        throw new ValidationException(`Value ${field.name} was found to be undefined!!`);
      }

      if (!ValidateTypes(reqValue, field.type)) {
        throw new ValidationException(
          `Value is not of the right type. Value: ${reqValue} Type: ${typeof reqValue} Expected: ${field.type}`,
        );
      }
      // The value should be here, lets add it to the final record and santize the input if supported.
      if (field.PostProcess) validatedRecord[field.name] = field.PostProcess(reqValue);
      else validatedRecord[field.name] = reqValue;
    }
    return validatedRecord;
  } catch (ex: any) {
    logger.warn(
      { reqInputs: reqInputs, validInputs: validInputs, err: ex },
      "Input validation failed",
    );
    throw new ValidationException("Input validation failed", ex);
  }
}

/**
 * @param val - value of type to be checked.
 * @param expected - The expected type provided by the ExpectedTypes Type.
 * @returns - A boolean determining if the type was checked.
 */
function ValidateTypes(val: any, expected: ExpectedTypes): boolean {
  // use a switch to handle the more complicated types.
  // All the other primitive types will be handled by the default case.
  switch (expected) {
    case "array":
      return Array.isArray(val);
      break;
    case "NOVERIFY":
      // For this we do not care to validate the types. This should be treated as dangerous.
      return true;
      break;
    default:
      return typeof val === expected;
  }
}

export function processMarkerStringSizes(value: string): MARKER_SIZE_CATEGORIES {
  switch (value) {
    case "TINY":
      return "TINY";
    case "SMALL":
      return "SMALL";
    case "MEDIUM":
      return "MEDIUM";
    case "LARGE":
      return "LARGE";
    case "HUGE":
      return "HUGE";
    case "GARGANTUAN":
      return "GARGANTUAN";
    default:
      return "MEDIUM";
  }
}

//#region Validation
/**
 * This function will determine if the action taking place is allowed.
 * @param issuer - the player that is calling for a change
 * @param reciever - the player that is recieving the change
 * @returns Boolean to determine if the action is validated
 */
export function softAuthenticate(
  issuer_session_id: string,
  reciever_id: string,
  room: StateHandlerRoom,
): boolean {
  const issuer: Player | null = room.state.getPlayerBySessionId(issuer_session_id);
  const reciever: Player | null = room.state.getPlayerByUserId(reciever_id);
  if (issuer === null) return false;
  if (reciever === null) return false;

  return authenticateHostAction(issuer_session_id, room) || issuer.userId === reciever.userId;
}

export function authenticateHostAction(session_id: string, room: StateHandlerRoom): boolean {
  // console.log("start authentication")
  const user: Player | null = room.state.getPlayerBySessionId(session_id);
  if (user === null) return false;

  return (
    room.state.currentHostUserId !== undefined &&
    user.isHost &&
    room.state.currentHostUserId === user.userId
  );
}

function CreatePlayerDaoFromState(
  history_id: number,
  player: Player[],
): PlayerMovementHistoryDAO[] {
  return player.map((p: Player): PlayerMovementHistoryDAO => {
    const position = p.position;
    const initiative = p.initiative;
    const health = p.health;
    const totalHealth = p.totalHealth;
    const deathSaves = p.deathSaves;
    const lifeSaves = p.lifeSaves;
    const statuses: string[] = p.statuses.map((val: CharacterStatus): string => {
      return val.toString();
    });

    return new PlayerMovementHistoryDAO(
      history_id,
      p.userId,
      position,
      initiative,
      health,
      totalHealth,
      deathSaves,
      lifeSaves,
      statuses,
    );
  });
}

function CreatePlayerDrawingDaoFromState(
  history_id: number,
  player: Player[],
): DrawingHistoryDAO[] {
  const drawingHistoryDao: DrawingHistoryDAO[] = [];
  player.forEach((p: Player): void => {
    const freeDrawings: LineDrawing[] = p.drawings.toArray();
    const circleDrawing: CircleDrawing[] = p.circleDrawing.toArray();
    const cubeDrawing: CubeDrawing[] = p.cubeDrawing.toArray();
    const arcDrawing: ArcDrawing[] = p.arcDrawing.toArray();
    const beamDrawing: BeamDrawing[] = p.beamDrawing.toArray();

    freeDrawings.forEach((drawing: LineDrawing): void => {
      const dao: DrawingHistoryDAO = new DrawingHistoryDAO(
        history_id,
        p.userId,
        DRAWING_TYPE.FREE,
        JSON.stringify(drawing),
      );

      drawingHistoryDao.push(dao);
    });
    circleDrawing.forEach((drawing: CircleDrawing): void => {
      const dao: DrawingHistoryDAO = new DrawingHistoryDAO(
        history_id,
        p.userId,
        DRAWING_TYPE.CIRCLE,
        JSON.stringify(drawing),
      );

      drawingHistoryDao.push(dao);
    });
    cubeDrawing.forEach((drawing: CubeDrawing): void => {
      const dao: DrawingHistoryDAO = new DrawingHistoryDAO(
        history_id,
        p.userId,
        DRAWING_TYPE.CUBE,
        JSON.stringify(drawing),
      );

      drawingHistoryDao.push(dao);
    });
    arcDrawing.forEach((drawing: ArcDrawing): void => {
      const dao: DrawingHistoryDAO = new DrawingHistoryDAO(
        history_id,
        p.userId,
        DRAWING_TYPE.ARC,
        JSON.stringify(drawing),
      );

      drawingHistoryDao.push(dao);
    });
    beamDrawing.forEach((drawing: BeamDrawing): void => {
      const dao: DrawingHistoryDAO = new DrawingHistoryDAO(
        history_id,
        p.userId,
        DRAWING_TYPE.BEAM,
        JSON.stringify(drawing),
      );

      drawingHistoryDao.push(dao);
    });
  });

  return drawingHistoryDao;
}

function CreateSummonsDaoFromState(history_id: number, player: Player[]): SummonsHistoryDao[] {
  const summonHistory: SummonsHistoryDao[] = [];
  player.forEach((p: Player): void => {
    p.summons.forEach((curSummon: Summons): void => {
      const summons_id: number = curSummon.id;
      const size_category: MARKER_SIZE_CATEGORIES = curSummon.size_category;
      const position: mLatLng = curSummon.position;
      const health: number = curSummon.health;
      const totalHealth: number = curSummon.totalHealth;
      const deathSaves: number = curSummon.deathSaves;
      const lifeSaves: number = curSummon.lifeSaves;
      const isVisible: boolean = curSummon.isVisible;
      const statuses: string[] = curSummon.statuses.map((val: CharacterStatus): string => {
        return val.toString();
      });

      const history: SummonsHistoryDao = new SummonsHistoryDao(
        history_id,
        summons_id,
        p.userId,
        size_category,
        position,
        health,
        totalHealth,
        deathSaves,
        lifeSaves,
        isVisible,
        statuses,
      );

      summonHistory.push(history);
    });
  });
  return summonHistory;
}

function CreateEnemyDaoFromState(history_id: number, enemies: Enemy[]): EnemyMovementHistoryDAO[] {
  return enemies.map((e: Enemy): EnemyMovementHistoryDAO => {
    const enemy_id: number = e.id;
    const position: mLatLng = e.position;
    const size_category: MARKER_SIZE_CATEGORIES = e.size_category;
    const initiaitive: number = e.initiative;
    const health: number = e.health;
    const totalHealth: number = e.totalHealth;
    const deathSaves: number = e.deathSaves;
    const lifeSaves: number = e.lifeSaves;
    const isVisible: boolean = e.isVisible;
    const statuses: string[] = e.statuses.map((val: CharacterStatus): string => {
      return val.toString();
    });

    return new EnemyMovementHistoryDAO(
      history_id,
      enemy_id,
      size_category,
      position,
      initiaitive,
      health,
      totalHealth,
      deathSaves,
      lifeSaves,
      isVisible,
      statuses,
    );
  });
}

// Save the current state
// if a client is provided, they will be sent the status of the save.
export function saveState(room: StateHandlerRoom, client?: Client): void {
  const data: ExportDataInterface | null = room.state.exportCurrentMapData() ?? null;

  if (data === null) {
    logger.error({ mapData: data }, "No Map present to save!");
    // client.send("exportData", new Error("Data was not saved!!"));
    return;
  }
  // const player_id = this.state._getPlayerBySessionId(client.sessionId);
  // if (player_id === undefined) return; // this data cannot be inserted into the table
  const host_id: string | undefined = room.state.currentHostUserId;
  if (host_id === undefined) {
    logger.error({ mapData: data }, "No Host present to save against!");
    return;
  }

  // TODO: This should be transformed into a transaction.
  logger.info({ mapData: data }, "Starting to save map");
  SaveHistoryDB.getInstance()
    .create(new SaveHistoryDAO(new Date(), data.map.id!, host_id, data.map.iconHeight))
    .then((history_id: number | null) => {
      if (history_id === null) return;

      const savePromises: Promise<any>[] = [];
      //we have the save history index we now need to insert into all other databases

      // Create a checkpoint for all players in the player_movement_history DB
      const players: Player[] = [...data.players.keys()]
        .map((key) => data.players.get(key))
        .filter((x) => x != undefined);

      const enemies: Enemy[] = [...data.enemies.keys()]
        .map((key) => data.enemies.get(key))
        .filter((x) => x != undefined);

      const playerMovementHistory: PlayerMovementHistoryDAO[] = CreatePlayerDaoFromState(
        history_id,
        players,
      );
      const drawingHistory: DrawingHistoryDAO[] = CreatePlayerDrawingDaoFromState(
        history_id,
        players,
      );
      const summonMovementHistory: SummonsHistoryDao[] = CreateSummonsDaoFromState(
        history_id,
        players,
      );
      const enemyMovementHistory: EnemyMovementHistoryDAO[] = CreateEnemyDaoFromState(
        history_id,
        enemies,
      );

      const playerSavePromise: Promise<number> =
        PlayerMovementHistoryDB.getInstance().bulkCreate(playerMovementHistory);
      const drawingSavePromise: Promise<number> =
        DrawingHistoryDB.getInstance().bulkCreate(drawingHistory);
      const summonSavePromise: Promise<number> =
        SummonsHistoryDB.getInstance().bulkCreate(summonMovementHistory);
      const enemySavePromise: Promise<number> =
        EnemyMovementHistoryDB.getInstance().bulkCreate(enemyMovementHistory);
      const initiativeSavePromise: Promise<any> = InitiativeHistoryDB.getInstance().create(
        new InitiativeHistoryDAO(history_id, data.map.initiativeIndex),
      );

      savePromises.push(
        playerSavePromise,
        drawingSavePromise,
        summonSavePromise,
        enemySavePromise,
        initiativeSavePromise,
      );

      if (client !== undefined) {
        Promise.allSettled(savePromises)
          .then((value: PromiseSettledResult<any>[]): void => {
            let errorAmount: number = 0;
            value.forEach((promiseReturn: PromiseSettledResult<any>): void => {
              if (promiseReturn.status === "rejected") {
                errorAmount++;
              }
            });
            /**
              0 = SUCCESS
              1 = WARNING - Partial Save
              2 = ERROR - NO SAVE
              */
            const sendRes: { level: number } = { level: 0 };
            if (errorAmount === 0) {
              sendRes.level = 0;
            } else if (errorAmount < value.length) {
              sendRes.level = 1;
            } else {
              sendRes.level = 2;
            }

            client.send("SaveStatus", sendRes);
          })
          .catch((e: any): void => {
            // This should never happen.
            logger.error({ err: e }, "Error saving map data!");
          });
      }
    })
    .catch((e: any): void => {
      if (client !== undefined) {
        // Send back a compelte failure
        logger.error({ err: e }, "Complete failure to save map");
        client.send("SaveStatus", { level: 2 });
      }
    });
}
