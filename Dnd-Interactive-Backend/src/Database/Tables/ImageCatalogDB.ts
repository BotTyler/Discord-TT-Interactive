import { PoolClient, QueryResult } from "pg";
import Database from "../Database";
import { DAO, DatabaseBase } from "../Interface/DatabaseObjectInterface";
import { logger } from "../../logger/logger";

export class ImageCatalogDAO extends DAO {
  public readonly img_catalog_id?: number;
  public readonly player_id: string;
  public readonly image_location: string;
  public readonly width: number;
  public readonly height: number;
  public readonly name: string;
  public readonly isDeleted: boolean;

  constructor(
    player_id: string,
    image_location: string,
    width: number,
    height: number,
    name: string,
    img_catalog_id?: number,
    isDeleted?: boolean,
  ) {
    super();
    this.img_catalog_id = img_catalog_id;
    this.player_id = player_id;
    this.image_location = image_location;
    this.width = width;
    this.height = height;
    this.name = name;
    this.isDeleted = isDeleted ? isDeleted : false;
  }

  getKeys(): string[] {
    return ["PLAYER_ID", "IMAGE_LOCATION", "WIDTH", "HEIGHT", "NAME", "IS_DELETED"];
  }
  getKeyTypes(): string[] {
    return ["text", "text", "numeric", "numeric", "text", "bool"];
  }
  getValues(): any[] {
    return [
      this.player_id,
      this.image_location,
      this.width,
      this.height,
      this.name,
      this.isDeleted,
    ];
    // return [this.enemy_id, this.image, this.name];
  }
  getIdName(): string {
    return "IMG_CATALOG_ID";
  }
  getIdValue() {
    return this.img_catalog_id;
  }
}

export class ImageCatalogDB extends DatabaseBase<ImageCatalogDAO> {
  private static instance: ImageCatalogDB | undefined = undefined;
  public static getInstance(): ImageCatalogDB {
    if (ImageCatalogDB.instance === undefined) ImageCatalogDB.instance = new ImageCatalogDB();
    return ImageCatalogDB.instance;
  }

  async selectAllImagesByPlayerId(player_id: string): Promise<ImageCatalogDAO[]> {
    const query = `
        SELECT 
          IC."PLAYER_ID" as player_id,
          IC."IMAGE_LOCATION" as image_location,
          IC."WIDTH" as width,
          IC."HEIGHT" as height,
          IC."NAME" as name,
          IC."IMG_CATALOG_ID" as img_catalog_id
        FROM "DND"."IMAGE_CATALOG" IC
        WHERE IC."PLAYER_ID" = $1
        AND IC."IS_DELETED" = false;`;
    logger.debug(query);

    const result: QueryResult<ImageCatalogDAO> | null = await Database.getInstance()
      .query(query, [player_id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });
    const rows: ImageCatalogDAO[] = result === null ? [] : result.rows;
    return rows.map((val: ImageCatalogDAO): ImageCatalogDAO => {
      return new ImageCatalogDAO(
        val.player_id,
        val.image_location,
        +val.width,
        +val.height,
        val.name,
        +val.img_catalog_id!,
      );
    });
  }

  // async selectByImageSrc(image_src: string): Promise<ImageCatalogDAO | null> {
  //   const query = `
  //       SELECT
  //         IC.player_id as player_ID,
  //         IC.image_location as image_location,
  //         IC.width as width,
  //         IC.height as height,
  //         IC.name as name,
  //         IC.img_catalog_id as img_catalog_id
  //       FROM public."Image_Catalog" IC
  //       AND IC.image_location = $1
  //       AND IC.is_deleted = false;`;
  //   logger.debug(query);
  //
  //   const result: QueryResult<ImageCatalogDAO> | null = await Database.getInstance()
  //     .query(query, [image_src])
  //     .catch((e) => {
  //       logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
  //       return null;
  //     });
  //   const rows: ImageCatalogDAO[] = result === null ? [] : result.rows;
  //   if (rows.length > 0) {
  //     const firstRow: ImageCatalogDAO = rows[0];
  //     return new ImageCatalogDAO(
  //       firstRow.player_id,
  //       firstRow.image_location,
  //       +firstRow.width,
  //       +firstRow.height,
  //       firstRow.name,
  //       +firstRow.img_catalog_id!,
  //     );
  //   }
  //   return null;
  // }

  async selectByPlayerIdAndSrc(
    player_id: string,
    image_src: string,
  ): Promise<ImageCatalogDAO | null> {
    const query = `
        SELECT 
          IC."PLAYER_ID" as player_ID,
          IC."IMAGE_LOCATION" as image_location,
          IC."WIDTH" as width,
          IC."HEIGHT" as height,
          IC."NAME" as name,
          IC."IMG_CATALOG_ID" as img_catalog_id,
          IC."IS_DELETED" as is_deleted
        FROM "DND"."IMAGE_CATALOG" IC
        WHERE IC."IMAGE_LOCATION" = $1
        AND IC."PLAYER_ID" = $2
        AND IC."IS_DELETED" = false;`;
    logger.debug(query);

    const result: QueryResult<ImageCatalogDAO> | null = await Database.getInstance()
      .query(query, [image_src, player_id])
      .catch((e) => {
        logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
        return null;
      });
    const rows: ImageCatalogDAO[] = result === null ? [] : result.rows;
    if (rows.length > 0) {
      const firstRow: ImageCatalogDAO = rows[0];
      return new ImageCatalogDAO(
        firstRow.player_id,
        firstRow.image_location,
        +firstRow.width,
        +firstRow.height,
        firstRow.name,
        +firstRow.img_catalog_id!,
      );
    }
    return null;
  }

  // Returns positive number for affected rows.
  async deleteImageByPlayerIdAndImageLocation(
    player_id: string,
    image_location: string,
  ): Promise<number> {
    const query = `
        UPDATE "DND"."IMAGE_CATALOG" IC
        SET IC."IS_DELETED" = true
        WHERE IC."IMAGE_LOCATION" = $1
        AND IC."PLAYER_ID" = $2
        AND IC."IS_DELETED" = false;`;
    logger.debug(query);

    const client: PoolClient = await Database.getInstance().connect();
    let broken: boolean = false;
    try {
      await client.query("BEGIN");
      const result = await client.query(query, [image_location, player_id]);
      const affected = result.rowCount ?? 0;
      if (affected > 1) {
        throw new Error(`More than 1 row would have been removed: ${affected} affected rows`);
      }
      await client.query("COMMIT");
      return affected;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {
        broken = true;
      });
      logger.error(
        {
          table: this.tableName,
          query: query,
          params: { player_id: player_id, location: image_location },
          err: err,
        },
        "Could not ***delete***",
      );
      throw err;
    } finally {
      client.release(broken);
    }
  }

  async create(data: ImageCatalogDAO): Promise<number | null> {
    return await super.create(data).then(async (id: number | null): Promise<number | null> => {
      if (id !== null) return id;

      // if the id is null, query the database to get the original ID
      const query = `
        SELECT
          IC."IMG_CATALOG_ID" as id 
        FROM "DND"."IMAGE_CATALOG" IC
        WHERE IC."IMAGE_NAME" = $1;`;
      logger.debug(query);

      const result: QueryResult<{ id: number }> | null = await Database.getInstance()
        .query(query, [data.image_location])
        .catch((e) => {
          logger.error({ table: this.tableName, query: query, err: e }, "Could not ***select***");
          return null;
        });

      const createdResultId: number | null = result === null ? null : +result.rows[0].id;
      return createdResultId;
    });
  }

  constructor() {
    super("IMAGE_CATALOG");
  }
}
