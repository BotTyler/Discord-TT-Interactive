import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { CampaignsDao } from "../../shared/LoadDataInterfaces";
import { logger } from "../../logger/logger";

export class MapDAO extends DAO {
  public readonly id?: number;
  public readonly image_id: number; // reference to image catalog
  public readonly name: string;
  public readonly player_id: string;
  public readonly isDeleted: boolean;

  constructor(image_id: number, name: string, player_id: string, isDeleted?: boolean, id?: number) {
    super();
    this.id = id;
    this.image_id = image_id;
    this.name = name;
    this.player_id = player_id;
    this.isDeleted = isDeleted ?? false;
  }

  getKeys(): string[] {
    return ["IMAGE_ID", "NAME", "PLAYER_ID", "IS_DELETED"];
  }
  getKeyTypes(): string[] {
    return ["bigint", "text", "text", "bool"];
  }
  getValues(): any[] {
    return [this.image_id, this.name, this.player_id, this.isDeleted];
  }
  getIdName(): string {
    return "ID";
  }
  getIdValue() {
    return this.id;
  }
}

export class MapDB extends DatabaseBase<MapDAO> {
  private static instance: MapDB | undefined = undefined;
  public static getInstance(): MapDB {
    if (MapDB.instance === undefined) MapDB.instance = new MapDB();
    return MapDB.instance;
  }
  constructor() {
    super("MAP");
  }

  async selectMapByUserId(userId: string): Promise<CampaignsDao[]> {
    const query = `
    SELECT 
      MP."ID" as id,
      IC."IMAGE_LOCATION" as image_location,
      IC."NAME" as image_name,
      IC."HEIGHT" as height,
      IC."WIDTH" as width,
      MP."NAME" as name,
      MP."PLAYER_ID" as player_id
    FROM "DND"."MAP" AS MP 
      JOIN "DND"."IMAGE_CATALOG" AS IC on IC."IMG_CATALOG_ID" = MP."IMAGE_ID"
    WHERE MP."PLAYER_ID" = $1
      AND MP."IS_DELETED" = false;`;
    logger.debug(query);

    const result: QueryResult<CampaignsDao> | null = await Database.getInstance()
      .query(query, [userId])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });

    const rows: CampaignsDao[] = result === null ? [] : result.rows;
    return rows.map((val: CampaignsDao): CampaignsDao => {
      return {
        id: +val.id,
        name: val.name,
        image_name: val.image_name,
        image_location: val.image_location,
        width: +val.width,
        height: +val.height,
        player_id: val.player_id,
      };
    });
  }

  async deleteMap(id: number): Promise<boolean> {
    const query = `
      UPDATE "DND"."MAP" M
      SET M."IS_DELETED" = true
      WHERE M."ID" = $1;
    `;
    logger.debug(query);
    const result: QueryResult<any> | null = await Database.getInstance()
      .query(query, [id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***update***");
        return null;
      });

    return result !== null;
  }
}
