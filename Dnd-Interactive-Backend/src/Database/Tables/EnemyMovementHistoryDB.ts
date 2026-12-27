import { mLatLng } from "../../shared/PositionInterface";
import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { MARKER_SIZE_CATEGORIES } from "../../shared/MarkerOptions";
import { logger } from "../../logger/logger";

export class EnemyMovementHistoryDAO extends DAO {
  private id?: number;
  private history_id: number;
  private enemy_id: number;
  private size_category: MARKER_SIZE_CATEGORIES;
  private position_lat: number;
  private position_lng: number;
  private initiaitive: number;
  private health: number;
  private totalHealth: number;
  private deathSaves: number;
  private lifeSaves: number;
  private isVisible: boolean;
  private statuses: string[];

  constructor(
    history_id: number,
    enemy_id: number,
    size_category: MARKER_SIZE_CATEGORIES,
    position: mLatLng,
    initiative: number,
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
    this.enemy_id = enemy_id;
    this.size_category = size_category;
    this.position_lat = position.lat;
    this.position_lng = position.lng;
    this.initiaitive = initiative;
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
      "ENEMY_ID",
      "SIZE_CATEGORY",
      "POSITION_LAT",
      "POSITION_LNG",
      "INITIATIVE",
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
      "numeric",
      "numeric",
      "int",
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
      this.enemy_id,
      this.size_category,
      this.position_lat,
      this.position_lng,
      this.initiaitive,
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

export class EnemyMovementHistoryDB extends DatabaseBase<EnemyMovementHistoryDAO> {
  private static instance: EnemyMovementHistoryDB | undefined = undefined;
  public static getInstance(): EnemyMovementHistoryDB {
    if (EnemyMovementHistoryDB.instance === undefined)
      EnemyMovementHistoryDB.instance = new EnemyMovementHistoryDB();
    return EnemyMovementHistoryDB.instance;
  }
  constructor() {
    super("ENEMY_MOVEMENT_HISTORY");
  }

  async getEnemyMovementAtHistoryId(history_id: number): Promise<EmhJoinInterface[]> {
    const query = `
        SELECT 
          EMH."ID" as id,
          E."ENEMY_ID" as enemy_id,
          EMH."HISTORY_ID" as history_id,
          E."NAME" as name,
          IC."IMAGE_LOCATION" as image_location,
          EMH."SIZE_CATEGORY" as size_category,
          EMH."IS_VISIBLE" as is_visible,
          EMH."POSITION_LAT" as position_lat,
          EMH."POSITION_LNG" as position_lng,
          EMH."HEALTH" as health,
          EMH."TOTAL_HEALTH" as total_health,
          EMH."DEATH_SAVES" as death_saves,
          EMH."LIFE_SAVES" as life_saves,
          EMH."INITIATIVE" as initiative,
          EMH."STATUSES" as statuses
        FROM "DND"."ENEMY_MOVEMENT_HISTORY" as EMH 
            JOIN "DND"."ENEMY" as E on EMH."ENEMY_ID" = E."ENEMY_ID"
            JOIN "DND"."IMAGE_CATALOG" as IC on E."IMAGE_ID" = IC."IMG_CATALOG_ID"
        WHERE EMH."HISTORY_ID" = $1;`;
    logger.debug(query);

    const result: QueryResult<EmhJoinInterface> | null = await Database.getInstance()
      .query(query, [history_id])
      .catch((e: any): null => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });

    const rowResults: EmhJoinInterface[] = result === null ? [] : result.rows;
    return rowResults.map((val: EmhJoinInterface): EmhJoinInterface => {
      return {
        id: +val.id,
        enemy_id: +val.enemy_id,
        history_id: +val.history_id,
        name: val.name,
        image_location: val.image_location,
        size_category: val.size_category,
        is_visible: val.is_visible,
        position_lat: +val.position_lat,
        position_lng: +val.position_lng,
        health: +val.health,
        total_health: +val.total_health,
        death_saves: +val.death_saves,
        life_saves: +val.death_saves,
        initiative: +val.initiative,
        statuses: val.statuses,
      };
    });
  }
}

export interface EmhJoinInterface {
  id: number;
  history_id: number;
  size_category: MARKER_SIZE_CATEGORIES;
  enemy_id: number;
  position_lat: number;
  position_lng: number;
  name: string;
  image_location: string;
  initiative: number;
  health: number;
  total_health: number;
  death_saves: number;
  life_saves: number;
  is_visible: boolean;
  statuses: string[];
}
