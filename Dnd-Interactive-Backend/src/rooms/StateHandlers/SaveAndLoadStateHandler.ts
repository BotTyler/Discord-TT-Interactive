import { Client } from "colyseus";
import {
  EmhJoinInterface,
  EnemyMovementHistoryDB,
} from "../../Database/Tables/EnemyMovementHistoryDB";
import {
  InitiativeHistoryDAO,
  InitiativeHistoryDB,
} from "../../Database/Tables/InitiativeHistoryDB";
import { MapDB } from "../../Database/Tables/MapDB";
import { PlayerMovementHistoryDB } from "../../Database/Tables/PlayerMovementHistoryDB";
import { SaveHistoryDB } from "../../Database/Tables/SaveHistoryDB";
import { SummonsHistoryDB } from "../../Database/Tables/SummonsHistoryDB";
import { Enemy } from "../../shared/Enemy";
import {
  CampaignsDao,
  LoadCampaign,
  LoadSaveHistory,
  PlayerSaveState,
  ShJoinInterface,
} from "../../shared/LoadDataInterfaces";
import { MapData } from "../../shared/Map";
import { Player } from "../../shared/Player";
import { mLatLng } from "../../shared/PositionInterface";
import { CharacterStatus } from "../../shared/StatusTypes";
import { Summons } from "../../shared/Summons";
import {
  authenticateHostAction,
  saveState,
  ValidateAllInputs,
  ValidationInputType,
} from "../../Util/Utils";
import { StateHandlerRoom } from "../StateHandlerRoom";
import { logger } from "../../logger/logger";
import {
  DRAWING_TYPE,
  DrawingHistoryDAO,
  DrawingHistoryDB,
} from "../../Database/Tables/DrawingHistoryDB";
import {
  ArcDrawing,
  BeamDrawing,
  CircleDrawing,
  CubeDrawing,
  LineDrawing,
} from "../../shared/DrawingInterface";

export function RegisterSaveAndLoadStateHandler(room: StateHandlerRoom): void {
  room.onMessage("getCampaigns", async (client: Client, data: any): Promise<void> => {
    logger.info({ client: client.sessionId, data: data }, "Started getCampaigns");

    const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
    if (player === null) {
      logger.warn({ client: client.sessionId }, "Player not found in Room");
      return client.error(666, "You are not Connected");
    }

    const mapList: CampaignsDao[] = await MapDB.getInstance().selectMapByUserId(player.userId);

    client.send("CampaignResult", mapList);
  });

  room.onMessage("getVersionsByCampaign", async (client: Client, data: any): Promise<void> => {
    logger.info({ client: client.sessionId, data: data }, "Started getVersionsByCampaign");
    try {
      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player not found in Room");
        return client.error(666, "You are not Connected");
      }
      const inputList: ValidationInputType[] = [
        { name: "campaign_id", type: "number", PostProcess: undefined },
      ];

      const validateParams: {
        campaign_id: number;
      } = ValidateAllInputs(data, inputList);
      const saveHistoryDao: LoadSaveHistory[] =
        await SaveHistoryDB.getInstance().selectByCampaignId(
          `${validateParams.campaign_id}`,
          player.userId,
        );

      client.send("CampaignVersionHistoryResult", saveHistoryDao);
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
      client.send("CampaignVersionHistoryResult", []);
    }
  });

  // Function that will set all the values of a room based on the chosen save
  room.onMessage("loadMap", async (client: Client, data: any): Promise<void> => {
    logger.info({ client: client.sessionId, data: data }, "Started loadMap");
    if (!authenticateHostAction(client.sessionId, room)) {
      logger.warn({ client: client.sessionId }, "Client Is not authorized for this action");
      return;
    }
    try {
      const inputList: ValidationInputType[] = [
        { name: "map_id", type: "number", PostProcess: undefined },
        { name: "history_id", type: "number", PostProcess: undefined },
      ];
      const validateParams: {
        map_id: number;
        history_id: number;
      } = ValidateAllInputs(data, inputList);

      const player: Player | null = room.state.getPlayerBySessionId(client.sessionId);
      if (player === null) {
        logger.warn({ client: client.sessionId }, "Player not found in Room");
        return;
      }

      const mapPromise = SaveHistoryDB.getInstance().selectByCampaignIdWithMap(
        validateParams.map_id,
        player.userId,
        validateParams.history_id,
      );
      const playerHistoryPromise =
        PlayerMovementHistoryDB.getInstance().getPlayerMovementAtHistoryId(
          validateParams.history_id,
        );
      const enemyHistoryPromise = EnemyMovementHistoryDB.getInstance().getEnemyMovementAtHistoryId(
        validateParams.history_id,
      );
      const ininitiativePromise = InitiativeHistoryDB.getInstance().selectByHistoryId(
        validateParams.history_id,
      );
      const summonsPromise = SummonsHistoryDB.getInstance().selectByHistoryId(
        validateParams.history_id,
      );
      const drawingPromise = DrawingHistoryDB.getInstance().selectByHistoryId(
        validateParams.history_id,
      );

      const savedHistoryData: [
        LoadCampaign[],
        PlayerSaveState[],
        EmhJoinInterface[],
        InitiativeHistoryDAO[],
        ShJoinInterface[],
        DrawingHistoryDAO[],
      ] = await Promise.all([
        mapPromise,
        playerHistoryPromise,
        enemyHistoryPromise,
        ininitiativePromise,
        summonsPromise,
        drawingPromise,
      ]);

      const mapInterface: LoadCampaign = savedHistoryData[0][0]; // Only want the first row
      const playerStates: PlayerSaveState[] = savedHistoryData[1] ?? [];
      const enemyStates: EmhJoinInterface[] = savedHistoryData[2] ?? [];
      const initiativeSave: InitiativeHistoryDAO = savedHistoryData[3][0]; // Only want the first row
      const summonsState: ShJoinInterface[] = savedHistoryData[4];
      const drawingState: DrawingHistoryDAO[] = savedHistoryData[5];

      logger.info(
        {
          history_id: validateParams.history_id,
        },
        "Finished loading states from DB",
      );

      // Start from a clean slate
      logger.info("Resetting Game");
      room.state.RESET_GAME();

      // Load the map first.
      const map: MapData = new MapData(
        {
          mapBase64: mapInterface.image_location,
          width: mapInterface.width,
          height: mapInterface.height,
          iconHeight: mapInterface.player_size,
          initiativeIndex: initiativeSave.initiative_index,
        },
        +mapInterface.map_id,
      );
      room.state.map = map;

      // load player data.
      playerStates.forEach((playerState: PlayerSaveState): void => {
        let player: Player | null = room.state.getPlayerByUserId(playerState.player_id) ?? null;
        if (player === null) {
          logger.info(
            { player: playerState.player_id, player_name: playerState.player_name },
            "Player is not present creaing a dummy player",
          );
          player = new Player({
            userId: playerState.player_id,
            name: playerState.player_name,
            avatarUri: playerState.player_avatar,
            sessionId: null,
          });
          player.isConnected = false;
          room.state.players.set(playerState.player_id, player);
        }
        // if (player === null) {
        //   // Player has not joined yet.
        //   return;
        // }

        player.position = new mLatLng(playerState.position_lat, playerState.position_lng);
        player.initiative = playerState.initiative;
        player.statuses = playerState.statuses.map(
          (status: string): CharacterStatus => new CharacterStatus(status),
        );
      });

      // Load the summons data
      summonsState.forEach((summonState: ShJoinInterface): void => {
        const player: Player | null = room.state.getPlayerByUserId(summonState.player_id);
        if (player === null) {
          // Player has not joined yet.
          logger.warn(
            { player: summonState.player_id, history_id: validateParams.history_id },
            "Somehow the player is not present and a summons list was gathered for that player!!! The player should have been created whether or not it was present in the room when the map was loaded.",
          );
          return;
        }

        const summon: Summons = new Summons({
          id: summonState.summons_id,
          player_id: player.userId,
          avatarUri: summonState.image_location,
          name: summonState.name,
          size_category: summonState.size_category,
          color: player.color,
        });
        summon.position = new mLatLng(summonState.position_lat, summonState.position_lng);
        summon.health = summonState.health;
        summon.totalHealth = summonState.total_health;
        summon.lifeSaves = summonState.life_saves;
        summon.deathSaves = summonState.death_saves;
        summon.isVisible = summonState.is_visible;
        player.summons = [...player.summons, summon];
        summon.statuses = summonState.statuses.map((status: string): CharacterStatus => {
          return new CharacterStatus(status);
        });
      });

      drawingState.forEach((drawingState: DrawingHistoryDAO): void => {
        const player: Player | null = room.state.getPlayerByUserId(drawingState.player_id);
        if (player === null) {
          // Player has not joined yet.
          logger.warn(
            { player: drawingState.player_id, history_id: validateParams.history_id },
            "Somehow the player is not present and a drawing list was gathered for that player!!! The player should have been created whether or not it was present in the room when the map was loaded.",
          );
          return;
        }

        const handleFreeDrawing = () => {
          const freeDrawing: LineDrawing = new LineDrawing([]);
          freeDrawing.fromJSON(drawingState.data);
          player.drawings.push(freeDrawing);
        };

        const handleCircleDrawing = () => {
          const circleDrawing: CircleDrawing = new CircleDrawing(new mLatLng(0, 0), 0);
          circleDrawing.fromJSON(drawingState.data);
          player.circleDrawing.push(circleDrawing);
        };

        const handleArcDrawing = () => {
          const arcDrawing: ArcDrawing = new ArcDrawing(new mLatLng(0, 0), new mLatLng(0, 0), 0);
          arcDrawing.fromJSON(drawingState.data);
          player.arcDrawing.push(arcDrawing);
        };

        const handleCubeDrawing = () => {
          const cubeDrawing: CubeDrawing = new CubeDrawing(new mLatLng(0, 0), 0);
          cubeDrawing.fromJSON(drawingState.data);
          player.cubeDrawing.push(cubeDrawing);
        };

        const handleBeamDrawing = () => {
          const beamDrawing: BeamDrawing = new BeamDrawing(new mLatLng(0, 0), new mLatLng(0, 0), 0);
          beamDrawing.fromJSON(drawingState.data);
          player.beamDrawing.push(beamDrawing);
        };

        switch (drawingState.type) {
          case DRAWING_TYPE.FREE:
            handleFreeDrawing();
            break;
          case DRAWING_TYPE.CIRCLE:
            handleCircleDrawing();
            break;
          case DRAWING_TYPE.ARC:
            handleArcDrawing();
            break;
          case DRAWING_TYPE.CUBE:
            handleCubeDrawing();
            break;
          case DRAWING_TYPE.BEAM:
            handleBeamDrawing();
            break;
          default:
            logger.error(
              { type: drawingState.type, data: drawingState.data },
              "Unknown drawing type provided!",
            );
            return;
        }
      });

      // Load Enemy Data
      enemyStates.forEach((enemyState: EmhJoinInterface): void => {
        const insertEnemy: Enemy = new Enemy({
          id: enemyState.enemy_id,
          avatarUri: enemyState.image_location,
          name: enemyState.name,
          size_category: enemyState.size_category,
        });

        insertEnemy.position = new mLatLng(enemyState.position_lat, enemyState.position_lng);
        insertEnemy.initiative = enemyState.initiative;
        insertEnemy.health = enemyState.health;
        insertEnemy.totalHealth = enemyState.total_health;
        insertEnemy.deathSaves = enemyState.death_saves;
        insertEnemy.lifeSaves = enemyState.life_saves;
        insertEnemy.isVisible = enemyState.is_visible;
        insertEnemy.statuses = enemyState.statuses.map((status: string): CharacterStatus => {
          return new CharacterStatus(status);
        });

        room.state.enemies.set(`${insertEnemy.id}`, insertEnemy);
      });
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });

  room.onMessage("exportMap", (client: Client, data: any): void => {
    logger.info({ client: client.sessionId, data: data }, "Started exportMap");
    if (!authenticateHostAction(client.sessionId, room)) {
      logger.warn({ client: client.sessionId }, "Client Is not authorized for this action");
      return;
    }
    try {
      const inputList: ValidationInputType[] = [
        { name: "isAutosave", type: "boolean", PostProcess: undefined },
      ];

      const validateParams: any = ValidateAllInputs(data, inputList);
      if (validateParams.isAutosave) {
        // For autosave we will not want to notify the client on a save.
        // we only want to notify when it was intentional.
        logger.info({ sessionId: client.sessionId }, "Autosaving...");
        saveState(room);
      } else {
        logger.info({ sessionId: client.sessionId }, "Player save...");
        saveState(room, client);
      }
    } catch (error) {
      logger.error({ err: error }, "Unexpected Error");
    }
  });
}
