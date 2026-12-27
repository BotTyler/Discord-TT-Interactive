import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { LoadCampaign, LoadSaveHistory } from "../../shared/LoadDataInterfaces";
import { logger } from "../../logger/logger";

export class SaveHistoryDAO extends DAO {
  public readonly id?: number;
  public readonly date: Date;
  public readonly map: number;
  public readonly player_id: string;
  public readonly player_size: number;

  constructor(date: Date, map: number, player_id: string, player_size: number, id?: number) {
    super();
    this.id = id;
    this.date = date;
    this.player_id = player_id;
    this.map = map;
    this.player_size = player_size;
  }

  getKeys(): string[] {
    return ["DATE", "MAP", "PLAYER_ID", "PLAYER_SIZE"];
  }
  getKeyTypes(): string[] {
    return ["timestamptz", "bigint", "text", "bigint"];
  }
  getValues(): any[] {
    return [this.date.toISOString(), this.map, this.player_id, this.player_size];
  }
  getIdName(): string {
    return "ID";
  }
  getIdValue() {
    return this.id;
  }
}

export class SaveHistoryDB extends DatabaseBase<SaveHistoryDAO> {
  private static instance: SaveHistoryDB | undefined = undefined;
  public static getInstance(): SaveHistoryDB {
    if (SaveHistoryDB.instance === undefined) SaveHistoryDB.instance = new SaveHistoryDB();
    return SaveHistoryDB.instance;
  }
  constructor() {
    super("SAVE_HISTORY");
  }

  async selectByCampaignId(campaign_id: string, player_id: string): Promise<LoadSaveHistory[]> {
    const query = `
      SELECT
        SH."ID" as id,
        SH."DATE" as date,
        SH."MAP" as map,
        SH."PLAYER_ID" as player_id,
        SH."PLAYER_SIZE" as player_size
      FROM "DND"."SAVE_HISTORY" SH
      WHERE SH."MAP" = $1 
        AND SH."PLAYER_ID" = $2
      ORDER BY SH."DATE" DESC
      LIMIT 20;`;
    logger.debug(query);

    const result: QueryResult<SaveHistoryDAO> | null = await Database.getInstance()
      .query(query, [campaign_id, player_id])
      .catch((e) => {
        logger.error(
          { table: this.tableName, method: "selectByCampaignId", query: query, err: e },
          "Could not ***select***",
        );
        return null;
      });
    const rows: SaveHistoryDAO[] = result === null ? [] : result.rows;

    return rows.map((val: SaveHistoryDAO): LoadSaveHistory => {
      return {
        id: val.id!,
        map: val.map,
        date: val.date,
        player_id: val.player_id,
        player_size: +val.player_size,
      };
    });
  }

  async selectByCampaignIdWithMap(
    campaign_id: number,
    player_id: string,
    save_history_id: number,
  ): Promise<LoadCampaign[]> {
    const query = `
      SELECT
        SH."ID" as id,
        MP."ID" as map_id,
        SH."PLAYER_SIZE" as player_size,
        MP."NAME" as name,
        IC."WIDTH" as width,
        IC."HEIGHT" as height,
        IC."IMAGE_LOCATION" as image_location
      FROM "DND"."SAVE_HISTORY" SH
        JOIN "DND"."MAP" as MP on MP."ID" = SH."MAP"
        JOIN "DND"."IMAGE_CATALOG" as IC on IC."IMG_CATALOG_ID" = MP."IMAGE_ID"
	    WHERE SH."MAP" = $1
        AND SH."PLAYER_ID" = $2
        AND SH."ID" = $3;`;
    logger.debug(query);

    const result: QueryResult<LoadCampaign> | null = await Database.getInstance()
      .query(query, [campaign_id, player_id, save_history_id])
      .catch((e) => {
        logger.error(
          { table: this.tableName, method: "selectByCampaignIdWithMap", query: query, err: e },
          "Could not ***select***",
        );
        return null;
      });
    const rows: LoadCampaign[] = result === null ? [] : result.rows;

    return rows.map((val: LoadCampaign): LoadCampaign => {
      return {
        id: +val.id!,
        map_id: +val.map_id,
        name: val.name,
        image_location: val.image_location,
        player_size: +val.player_size,
        height: +val.height,
        width: +val.width,
      };
    });
  }
}
