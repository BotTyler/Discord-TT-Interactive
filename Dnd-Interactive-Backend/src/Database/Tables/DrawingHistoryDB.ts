import { QueryResult } from "pg";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import Database from "../Database";
import { logger } from "../../logger/logger";

export enum DRAWING_TYPE {
  FREE = 1,
  CIRCLE = 2,
  ARC = 3,
  CUBE = 4,
  BEAM = 5,
}
/*
id|history_id|player_id|TYPE|DATA|
--+----------+---------+----+----+
*/

export class DrawingHistoryDAO extends DAO {
  public readonly id?: string;
  public readonly history_id: number;
  public readonly player_id: string;
  public readonly type: DRAWING_TYPE;
  public readonly data: string;

  constructor(
    history_id: number,
    player_id: string,
    type: DRAWING_TYPE,
    data: string,
    id?: string,
  ) {
    super();
    this.id = id;
    this.history_id = history_id;
    this.player_id = player_id;
    this.type = type;
    this.data = data;
  }

  getKeys(): string[] {
    return ["HISTORY_ID", "PLAYER_ID", "TYPE", "DATA"];
  }
  getKeyTypes(): string[] {
    return ["bigint", "text", "int", "text"];
  }
  getValues(): any[] {
    return [this.history_id, this.player_id, this.type, this.data];
  }
  getIdName(): string {
    return "ID";
  }
  getIdValue() {
    return this.id;
  }
}

export class DrawingHistoryDB extends DatabaseBase<DrawingHistoryDAO> {
  private static instance: DrawingHistoryDB | null = null;
  public static getInstance(): DrawingHistoryDB {
    if (DrawingHistoryDB.instance === null) DrawingHistoryDB.instance = new DrawingHistoryDB();
    return DrawingHistoryDB.instance;
  }

  async selectByHistoryId(history_id: number): Promise<DrawingHistoryDAO[]> {
    const query = `
        SELECT
          DH."ID" as id,
          DH."HISTORY_ID" as history_id,
          DH."PLAYER_ID" as player_id,
          DH."TYPE" as type,
          DH."DATA" as data,
        FROM "DND"."DRAWING_HISTORY" as DH 
            WHERE DH."HISTORY_ID" = $1;`;
    logger.debug(query);

    const result: QueryResult<DrawingHistoryDAO> | null = await Database.getInstance()
      .query(query, [history_id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });
    const rowResult: DrawingHistoryDAO[] = result ? result.rows : [];
    return rowResult.map((drawing: DrawingHistoryDAO): DrawingHistoryDAO => {
      const id: string | undefined = drawing.id;
      const history_id: number = +drawing.history_id;
      const player_id: string = drawing.player_id;
      const type: DRAWING_TYPE = +drawing.type;
      const data: string = drawing.data;

      return new DrawingHistoryDAO(history_id, player_id, type, data, id);
    });
  }

  constructor() {
    super("DRAWING_HISTORY");
  }
}
