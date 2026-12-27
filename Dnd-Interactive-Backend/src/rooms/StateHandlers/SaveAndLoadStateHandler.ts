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

      const savedHistoryData: [
        LoadCampaign[],
        PlayerSaveState[],
        EmhJoinInterface[],
        InitiativeHistoryDAO[],
        ShJoinInterface[],
      ] = await Promise.all([
        mapPromise,
        playerHistoryPromise,
        enemyHistoryPromise,
        ininitiativePromise,
        summonsPromise,
      ]);

      const mapInterface: LoadCampaign = savedHistoryData[0][0];
      const playerStates: PlayerSaveState[] = savedHistoryData[1] ?? [];
      const enemyStates: EmhJoinInterface[] = savedHistoryData[2] ?? [];
      const initiativeSave: InitiativeHistoryDAO = savedHistoryData[3][0];
      const summonsState: ShJoinInterface[] = savedHistoryData[4];

      logger.info(
        {
          map: mapInterface,
          players: playerStates,
          enemies: enemyStates,
          initiative: initiativeSave,
          summons: summonsState,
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
