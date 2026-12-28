import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { logger } from "../../logger/logger";

export class InitiativeHistoryDAO extends DAO {
  public readonly id?: number;
  public readonly history_id: number;
  public readonly initiative_index: number;

  constructor(history_id: number, initiative_index: number, id?: number) {
    super();
    this.id = id;
    this.initiative_index = initiative_index;
    this.history_id = history_id;
  }

  getKeys(): string[] {
    return ["INITIATIVE_INDEX", "HISTORY_ID"];
  }
  getKeyTypes(): string[] {
    return ["int", "bigint"];
  }
  getValues(): any[] {
    return [this.initiative_index, this.history_id];
  }
  getIdName(): string {
    return "ID";
  }
  getIdValue() {
    return this.id;
  }
}

export class InitiativeHistoryDB extends DatabaseBase<InitiativeHistoryDAO> {
  private static instance: InitiativeHistoryDB | undefined = undefined;
  public static getInstance(): InitiativeHistoryDB {
    if (InitiativeHistoryDB.instance === undefined)
      InitiativeHistoryDB.instance = new InitiativeHistoryDB();
    return InitiativeHistoryDB.instance;
  }
  constructor() {
    super("INITIATIVE_HISTORY");
  }

  async selectByHistoryId(history_id: number): Promise<InitiativeHistoryDAO[]> {
    const query = `
      SELECT 
        IH."ID" as id,
        IH."INITIATIVE_INDEX" as initiative_index,
        IH."HISTORY_ID" as history_id
      FROM "DND"."INITIATIVE_HISTORY" IH
        WHERE IH."HISTORY_ID" = $1;
    `;
    logger.debug(query);

    const result: QueryResult<InitiativeHistoryDAO> | null = await Database.getInstance()
      .query(query, [history_id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });
    const rows: InitiativeHistoryDAO[] = result === null ? [] : result.rows;
    return rows.map((val: InitiativeHistoryDAO): InitiativeHistoryDAO => {
      return new InitiativeHistoryDAO(+val.history_id, +val.initiative_index, +val.id!);
    });
  }
}
