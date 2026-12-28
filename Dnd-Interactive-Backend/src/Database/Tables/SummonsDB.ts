import { QueryResult } from "pg";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import Database from "../Database";
import { logger } from "../../logger/logger";

export class SummonsDao extends DAO {
  public summons_id?: number;
  public player_id: string;
  public image_id: number;
  public name: string;
  constructor(image_id: number, name: string, player_id: string, summons_id?: number) {
    super();
    this.summons_id = summons_id;
    this.player_id = player_id;
    this.image_id = image_id;
    this.name = name;
  }

  getKeys(): string[] {
    return ["IMAGE_ID", "PLAYER_ID", "NAME"];
  }
  getKeyTypes(): string[] {
    return ["bigint", "text", "text"];
  }
  getValues(): any[] {
    return [this.image_id, this.player_id, this.name];
  }
  getIdName(): string {
    return "SUMMONS_ID";
  }
  getIdValue() {
    return this.summons_id;
  }
}

export class SummonsDB extends DatabaseBase<SummonsDao> {
  private static instance: SummonsDB | undefined = undefined;
  public static getInstance(): SummonsDB {
    if (SummonsDB.instance === undefined) SummonsDB.instance = new SummonsDB();
    return SummonsDB.instance;
  }

  async selectById(id: any): Promise<SummonsDao | null> {
    const query = `
      SELECT
        S."SUMMONS_ID" as summons_id,
        S."PLAYER_ID" as player_id,
        S."IMAGE_ID" as image_id,
        S."NAME" as name,
      FROM "DND"."${this.tableName}" S
      WHERE S."SUMMONS_ID" = $1;`;
    logger.debug(query);

    const result: QueryResult<SummonsDao> | undefined = await Database.getInstance()
      .query(query, [id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return undefined;
      });
    const rowResult: SummonsDao | null = result?.rows[0] ?? null;
    if (rowResult === null) return null;

    return new SummonsDao(
      +rowResult.image_id,
      rowResult.name,
      rowResult.player_id,
      +rowResult.summons_id!,
    );
  }

  constructor() {
    super("SUMMONS");
  }
}
