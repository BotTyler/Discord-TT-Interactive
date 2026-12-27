import { QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { logger } from "../../logger/logger";

export class PlayerDAO extends DAO {
  private id: string;
  private name: string;
  private avatar_uri: string;

  constructor(id: string, name: string, avatar_uri: string) {
    super();
    this.id = id;
    this.name = name;
    this.avatar_uri = avatar_uri;
  }

  getKeys(): string[] {
    return [this.getIdName(), "NAME", "AVATAR_URI"];
  }
  getKeyTypes(): string[] {
    return ["text", "text", "text"];
  }
  getValues(): any[] {
    return [this.getIdValue(), this.name, this.avatar_uri];
  }
  getIdName(): string {
    return "USER_ID";
  }
  getIdValue() {
    return this.id;
  }
}

export class PlayerDB extends DatabaseBase<PlayerDAO> {
  private static instance: PlayerDB | undefined = undefined;
  public static getInstance(): PlayerDB {
    if (PlayerDB.instance === undefined) PlayerDB.instance = new PlayerDB();
    return PlayerDB.instance;
  }
  async create(data: PlayerDAO): Promise<number | null> {
    const keys = data.getKeys().map((key) => `"${key}"`);
    const values = data.getValues();
    const placeholders = data.getPlaceHolders();

    const query = `
      INSERT INTO "DND"."PLAYER" (${keys.join(", ")}) 
        VALUES (${placeholders.join(", ")}) 
        ON CONFLICT ("USER_ID") 
          DO UPDATE SET "NAME" = EXCLUDED."NAME",
          "AVATAR_URI" = EXCLUDED."AVATAR_URI"
        RETURNING "${data.getIdName()}" as id;`;
    logger.debug(query);

    const result: QueryResult<{ id: number }> | null = await Database.getInstance()
      .query(query, values)
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***insert***");
        return null;
      });

    if (result === null || result.rows.length === 0) {
      return null;
    }

    return +result.rows[0].id;
  }
  constructor() {
    super("PLAYER");
  }
}
