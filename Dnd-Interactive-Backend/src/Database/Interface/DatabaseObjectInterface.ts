import { QueryResult } from "pg";
import Database from "../Database";
import { logger } from "../../logger/logger";

export abstract class DatabaseBase<T extends DAO> {
  protected tableName: string;
  constructor(tableName: string) {
    this.tableName = tableName;
  }

  async create(data: T): Promise<number | null> {
    const keys = data.getKeys().map((key) => `"${key}"`);
    const values = data.getValues();
    const placeholders = data.getPlaceHolders();

    const query = `
      INSERT INTO "DND"."${this.tableName}" 
        (${keys.join(", ")}) 
      VALUES (${placeholders.join(", ")}) 
      RETURNING "${data.getIdName()}" as id`;
    logger.debug(query);
    const result: QueryResult<{ id: number }> | null = await Database.getInstance()
      .query(query, values)
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***insert***");
        return null;
      });

    const createdResultId: number | null = result === null ? null : +result.rows[0].id;
    return createdResultId;
  }

  async bulkCreate(data: T[]): Promise<number> {
    if (data.length <= 0) {
      logger.warn({ method: "bulkCreate", table: this.tableName }, "No data provided to save");
      return 0;
    }
    const keys: string[] = data[0].getKeys();
    const quotedKeys: string[] = data[0].getKeys().map((key) => `"${key}"`);
    const keyTypes: string[] = data[0].getKeyTypes().map((type: string, index: number): string => {
      // keys and keyTypes should be the same size. Enforced by DAO restriction at bottom of class.
      const key: string = keys[index];
      return `"${key}" ${type}`;
    });

    const insertData: any[] = [];
    data.forEach((item: T): void => {
      const insertObject: any = {};
      const values: any[] = item.getValues();

      keys.forEach((key: string, index: number): void => {
        insertObject[key] = values[index];
      });

      insertData.push(insertObject);
    });

    const query: string = `
      INSERT INTO "DND"."${this.tableName}" 
        (${quotedKeys.join(", ")})
      SELECT ${quotedKeys.join(", ")}
      FROM jsonb_to_recordset($1::jsonb) AS t(${keyTypes.join(", ")});
    `;
    logger.debug(query);

    const result: QueryResult<{ id: number }> | null = await Database.getInstance()
      .query(query, [this.toJsonParam(insertData)])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***insert***");
        return null;
      });

    return result?.rows.length ?? 0;
  }

  // Removing this function as it is a destructive opperation that is not supported by the current schema. May bring it back as part of a CRON job operation to remove old rows.
  // async delete(id: number): Promise<void> {
  //   const query = `DELETE FROM public."${this.tableName}" WHERE id = $1`;
  //   logger.debug(query);
  //
  //   await Database.getInstance()
  //     .query(query, [id])
  //     .catch((e) => {
  //       logger.error({ table: this.tableName, query: query, err: e }, "Could not ***delete***");
  //       return undefined;
  //     });
  // }

  async update(data: T): Promise<number | null> {
    const keys = data.getKeys();
    const values = data.getValues();
    logger.debug({ keys: keys, values: values }, "Why no work");

    const query = `
      UPDATE "DND"."${this.tableName}" 
      SET ${keys.map((key, i) => `"${key}" = $${i + 1}`).join(", ")} 
      WHERE "${data.getIdName()}" = $${keys.length + 1} 
      RETURNING "${data.getIdName()}" as id`;
    logger.debug({ data: data }, query);

    const result: QueryResult<{ id: number }> | null = await Database.getInstance()
      .query(query, [...values, data.getIdValue()])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***update***");
        return null;
      });

    const createdResultId: number | null = result === null ? null : +result.rows[0].id;
    return createdResultId;
  }

  // The JSON.stringfy method has limitations like bigint which can throw typeerrors when large enough ints are parsed.
  private toJsonParam(input: object | object[]): string {
    const rows = Array.isArray(input) ? input : [input];

    return JSON.stringify(rows, (_key, value) => {
      return typeof value === "bigint" ? value.toString() : value;
    });
  }
}

export abstract class DAO {
  abstract getKeys(): string[];
  abstract getKeyTypes(): string[];
  abstract getValues(): any[];
  abstract getIdName(): string;
  abstract getIdValue(): any;
  getPlaceHolders(): string[] {
    return this.getKeys().map((_, i) => {
      return `$${i + 1}`;
    });
  }
  // constructor() {
  //   const keys: string[] = this.getKeys();
  //   const keyTypes: string[] = this.getKeyTypes();
  //   const values: any[] = this.getValues();
  //
  //   if (keys.length !== keyTypes.length) {
  //     throw Error(
  //       `DAO class has a mismatch in key -> keyTypes size.\nkeys: ${keys}\nkeyTypes:${keyTypes}`,
  //     );
  //   }
  //   if (keys.length !== values.length) {
  //     throw Error(
  //       `DAO class has a mismatch in key -> value size.\nkeys: ${keys}\nValues:${values}`,
  //     );
  //   }
  // }
}
