import { mLatLng } from "../../shared/PositionInterface";
import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { PlayerSaveState } from "../../shared/LoadDataInterfaces";
import { logger } from "../../logger/logger";

export class PlayerMovementHistoryDAO extends DAO {
  public readonly pmh_id?: number;
  public readonly history_id: number;
  public readonly player_id: string;
  public readonly position_lat: number;
  public readonly position_lng: number;
  public readonly initiative: number;
  public readonly health: number;
  public readonly totalHealth: number;
  public readonly deathSaves: number;
  public readonly lifeSaves: number;
  public readonly statuses: string[];

  constructor(
    history_id: number,
    player_id: string,
    position: mLatLng,
    initiative: number,
    health: number,
    totalHealth: number,
    deathSaves: number,
    lifeSaves: number,
    statuses: string[],
    id?: number,
  ) {
    super();
    this.pmh_id = id;
    this.history_id = history_id;
    this.player_id = player_id;
    this.position_lat = position.lat;
    this.position_lng = position.lng;
    this.initiative = initiative;
    this.health = health;
    this.totalHealth = totalHealth;
    this.deathSaves = deathSaves;
    this.lifeSaves = lifeSaves;
    this.statuses = statuses;
  }

  getKeys(): string[] {
    return [
      "HISTORY_ID",
      "PLAYER_ID",
      "POSITION_LAT",
      "POSITION_LNG",
      "INITIATIVE",
      "HEALTH",
      "TOTAL_HEALTH",
      "DEATH_SAVES",
      "LIFE_SAVES",
      "STATUSES",
    ];
  }

  getKeyTypes(): string[] {
    return [
      "bigint",
      "text",
      "numeric",
      "numeric",
      "int",
      "bigint",
      "bigint",
      "int",
      "int",
      "text[]",
    ];
  }

  getValues(): any[] {
    return [
      this.history_id,
      this.player_id,
      this.position_lat,
      this.position_lng,
      this.initiative,
      this.health,
      this.totalHealth,
      this.deathSaves,
      this.lifeSaves,
      this.statuses,
    ];
  }
  getIdName(): string {
    return "PMH_ID";
  }
  getIdValue() {
    return this.pmh_id;
  }
}

export class PlayerMovementHistoryDB extends DatabaseBase<PlayerMovementHistoryDAO> {
  private static instance: PlayerMovementHistoryDB | undefined = undefined;
  public static getInstance(): PlayerMovementHistoryDB {
    if (PlayerMovementHistoryDB.instance === undefined)
      PlayerMovementHistoryDB.instance = new PlayerMovementHistoryDB();
    return PlayerMovementHistoryDB.instance;
  }
  constructor() {
    super("PLAYER_MOVEMENT_HISTORY");
  }

  async getPlayerMovementAtHistoryId(history_id: number): Promise<PlayerSaveState[]> {
    const query = `SELECT
        pmh."HISTORY_ID" as history_id,
        pmh."POSITION_LAT" as position_lat,
        pmh."POSITION_LNG" as position_lng,
        pmh."INITIATIVE" as initiative,
        pmh."HEALTH" as health,
        pmh."TOTAL_HEALTH" as total_health,
        pmh."DEATH_SAVES" as death_saves,
        pmh."LIFE_SAVES" as life_saves,
        pmh."STATUSES" as statuses,
        p."USER_ID" as player_id,
        p."NAME" as player_name,
        p."AVATAR_URI" as player_avatar
      FROM "DND"."PLAYER_MOVEMENT_HISTORY" pmh
      JOIN "DND"."PLAYER" as p ON pmh."PLAYER_ID" = p."USER_ID"
      WHERE pmh."HISTORY_ID" = $1;`;
    logger.debug(query);

    const result: QueryResult<PlayerSaveState> | null = await Database.getInstance()
      .query(query, [history_id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***insert***");
        return null;
      });

    const rows: PlayerSaveState[] = result === null ? [] : result.rows;
    return rows.map((val: PlayerSaveState): PlayerSaveState => {
      return {
        player_id: val.player_id,
        player_name: val.player_name,
        player_avatar: val.player_avatar,
        position_lat: +val.position_lat,
        position_lng: +val.position_lng,
        health: +val.health,
        total_health: +val.total_health,
        life_saves: +val.life_saves,
        death_saves: +val.death_saves,
        initiative: +val.initiative,
        statuses: val.statuses,
        history_id: val.history_id,
        pmh_id: val.pmh_id,
      };
    });
  }
}
