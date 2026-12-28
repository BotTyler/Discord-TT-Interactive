import { QueryResult } from "pg";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import Database from "../Database";
import { logger } from "../../logger/logger";

export class EnemyDAO extends DAO {
  public enemy_id?: number;
  public image_id: number;
  public name: string;
  constructor(image_id: number, name: string, enemy_id?: number) {
    super();
    this.enemy_id = enemy_id;
    this.image_id = image_id;
    this.name = name;
  }

  getKeys(): string[] {
    return ["IMAGE_ID", "NAME"];
  }
  getKeyTypes(): string[] {
    return ["bigint", "text"];
  }
  getValues(): any[] {
    return [this.image_id, this.name];
  }
  getIdName(): string {
    return "ENEMY_ID";
  }
  getIdValue() {
    return this.enemy_id;
  }
}

export class EnemyDB extends DatabaseBase<EnemyDAO> {
  private static instance: EnemyDB | undefined = undefined;
  public static getInstance(): EnemyDB {
    if (EnemyDB.instance === undefined) EnemyDB.instance = new EnemyDB();
    return EnemyDB.instance;
  }

  async selectById(id: number): Promise<EnemyDAO | null> {
    const query = `
      SELECT
        E."ENEMY_ID" as enemy_id,
        E."IMAGE_ID" as image_id,
        E."NAME" as name
      FROM "DND"."${this.tableName}" E
      WHERE E."ENEMY_ID" = $1;`;
    logger.debug(query);

    const result: QueryResult<EnemyDAO> | undefined = await Database.getInstance()
      .query(query, [id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return undefined;
      });
    const rowResult: EnemyDAO | null = result?.rows[0] ?? null;
    if (rowResult === null) return null;

    const enemy_id: number = +rowResult.enemy_id!;
    const enemy_name: string = rowResult.name;
    const image_id: number = +rowResult.image_id;

    return new EnemyDAO(image_id, enemy_name, enemy_id);
  }

  constructor() {
    super("ENEMY");
  }
}
