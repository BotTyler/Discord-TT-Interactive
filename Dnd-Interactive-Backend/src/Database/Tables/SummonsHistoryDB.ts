import { mLatLng } from "../../shared/PositionInterface";
import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { MARKER_SIZE_CATEGORIES } from "../../shared/MarkerOptions";
import { ShJoinInterface } from "../../shared/LoadDataInterfaces";
import { logger } from "../../logger/logger";

export class SummonsHistoryDao extends DAO {
  private id?: number;
  private history_id: number;
  private summons_id: number;
  private player_id: string;
  private size_category: MARKER_SIZE_CATEGORIES;
  private position_lat: number;
  private position_lng: number;
  private health: number;
  private totalHealth: number;
  private deathSaves: number;
  private lifeSaves: number;
  private isVisible: boolean;
  private statuses: string[];

  constructor(
    history_id: number,
    summons_id: number,
    player_id: string,
    size_category: MARKER_SIZE_CATEGORIES,
    position: mLatLng,
    health: number,
    totalHealth: number,
    deathsaves: number,
    lifeSaves: number,
    isVisible: boolean,
    statuses: string[],
    id?: number,
  ) {
    super();
    this.id = id;
    this.history_id = history_id;
    this.summons_id = summons_id;
    this.player_id = player_id;
    this.size_category = size_category;
    this.position_lat = position.lat;
    this.position_lng = position.lng;
    this.health = health;
    this.totalHealth = totalHealth;
    this.deathSaves = deathsaves;
    this.lifeSaves = lifeSaves;
    this.isVisible = isVisible;
    this.statuses = statuses;
  }

  getKeys(): string[] {
    return [
      "HISTORY_ID",
      "SUMMONS_ID",
      "PLAYER_ID",
      "SIZE_CATEGORY",
      "POSITION_LAT",
      "POSITION_LNG",
      "HEALTH",
      "TOTAL_HEALTH",
      "DEATH_SAVES",
      "LIFE_SAVES",
      "IS_VISIBLE",
      "STATUSES",
    ];
  }

  getKeyTypes(): string[] {
    return [
      "bigint",
      "bigint",
      "text",
      "text",
      "numeric",
      "numeric",
      "bigint",
      "bigint",
      "int",
      "int",
      "bool",
      "text[]",
    ];
  }

  getValues(): any[] {
    return [
      this.history_id,
      this.summons_id,
      this.player_id,
      this.size_category,
      this.position_lat,
      this.position_lng,
      this.health,
      this.totalHealth,
      this.deathSaves,
      this.lifeSaves,
      this.isVisible,
      this.statuses,
    ];
  }
  getIdName(): string {
    return "ID";
  }
  getIdValue() {
    return this.id;
  }
}

export class SummonsHistoryDB extends DatabaseBase<SummonsHistoryDao> {
  private static instance: SummonsHistoryDB | undefined = undefined;
  public static getInstance(): SummonsHistoryDB {
    if (SummonsHistoryDB.instance === undefined) SummonsHistoryDB.instance = new SummonsHistoryDB();
    return SummonsHistoryDB.instance;
  }
  constructor() {
    super("SUMMONS_HISTORY");
  }

  async selectByHistoryId(history_id: number) {
    const query = `
      SELECT 
        SH."ID" as id,
        S."SUMMONS_ID" as summons_id,
        S."PLAYER_ID" as player_id,
        SH."HISTORY_ID" as history_id,
        S."NAME" as name,
        IC."IMAGE_LOCATION" as image_location,
        SH."POSITION_LAT" as position_lat,
        SH."POSITION_LNG" as position_lng,
        SH."HEALTH" as health,
        SH."TOTAL_HEALTH" as total_health,
        SH."LIFE_SAVES" as life_saves,
        SH."DEATH_SAVES" as death_saves,
        SH."SIZE_CATEGORY" as size_category,
        SH."IS_VISIBLE" as is_visible,
        SH."STATUSES" as statuses
      FROM "DND"."SUMMONS_HISTORY" as SH 
        join "DND"."SUMMONS" as S on SH."SUMMONS_ID" = S."SUMMONS_ID"
        join "DND"."IMAGE_CATALOG" as IC on S."IMAGE_ID" = IC."IMG_CATALOG_ID"
      where SH."HISTORY_ID" = $1;`;
    logger.debug(query);

    const result: QueryResult<ShJoinInterface> | null = await Database.getInstance()
      .query(query, [history_id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });
    const rows: ShJoinInterface[] = result === null ? [] : result.rows;
    return rows.map((val: ShJoinInterface): ShJoinInterface => {
      return {
        id: +val.id,
        summons_id: +val.summons_id,
        player_id: val.player_id,
        history_id: +val.history_id,
        name: val.name,
        image_location: val.image_location,
        position_lat: +val.position_lat,
        position_lng: +val.position_lng,
        health: +val.health,
        total_health: +val.total_health,
        life_saves: +val.life_saves,
        death_saves: +val.death_saves,
        size_category: val.size_category,
        is_visible: val.is_visible,
        statuses: val.statuses,
      };
    });
  }
}
