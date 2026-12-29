CREATE SCHEMA "DND" AUTHORIZATION postgres;

CREATE TABLE "DND"."PLAYER" (
    "USER_ID" text NOT NULL,
    "NAME" text NOT NULL,
    "AVATAR_URI" text DEFAULT ''::text NOT NULL,
    CONSTRAINT "Player_avatar_uri_not_null" NOT NULL "AVATAR_URI",
    CONSTRAINT "Player_name_not_null" NOT NULL "NAME",
    CONSTRAINT "Player_pkey" PRIMARY KEY ("USER_ID"),
    CONSTRAINT "Player_user_id_not_null" NOT NULL "USER_ID"
);

CREATE TABLE "DND"."IMAGE_CATALOG" (
    "IMG_CATALOG_ID" bigserial NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "IMAGE_LOCATION" text NOT NULL,
    "WIDTH" numeric NOT NULL,
    "HEIGHT" numeric NOT NULL,
    "NAME" text DEFAULT ''::character varying NOT NULL,
    "IS_DELETED" bool DEFAULT false NOT NULL,
    CONSTRAINT "Image_Catalog_height_not_null" NOT NULL "HEIGHT",
    CONSTRAINT "Image_Catalog_image_name_key" UNIQUE ("IMAGE_LOCATION"),
    CONSTRAINT "Image_Catalog_image_name_not_null" NOT NULL "IMAGE_LOCATION",
    CONSTRAINT "Image_Catalog_img_catalog_id_not_null" NOT NULL "IMG_CATALOG_ID",
    CONSTRAINT "Image_Catalog_isdeleted_not_null" NOT NULL "IS_DELETED",
    CONSTRAINT "Image_Catalog_name_not_null" NOT NULL "NAME",
    CONSTRAINT "Image_Catalog_pkey" PRIMARY KEY ("IMG_CATALOG_ID"),
    CONSTRAINT "Image_Catalog_player_id_not_null" NOT NULL "PLAYER_ID",
    CONSTRAINT "Image_Catalog_width_not_null" NOT NULL "WIDTH"
);
ALTER TABLE "DND"."IMAGE_CATALOG" ADD CONSTRAINT "Image_Catalog_player_id_fkey" FOREIGN KEY ("PLAYER_ID") REFERENCES "DND"."PLAYER"("USER_ID");

CREATE TABLE "DND"."ENEMY" (
    "ENEMY_ID" bigserial NOT NULL,
    "NAME" text NOT NULL,
    "IMAGE_ID" bigint NOT NULL,
    CONSTRAINT "Enemy_enemy_id_not_null" NOT NULL "ENEMY_ID",
    CONSTRAINT "Enemy_image_id_not_null" NOT NULL "IMAGE_ID",
    CONSTRAINT "Enemy_name_not_null" NOT NULL "NAME",
    CONSTRAINT "Enemy_pkey" PRIMARY KEY ("ENEMY_ID")
);
ALTER TABLE "DND"."ENEMY" ADD CONSTRAINT "Enemy_image_id_fkey" FOREIGN KEY ("IMAGE_ID") REFERENCES "DND"."IMAGE_CATALOG"("IMG_CATALOG_ID");

CREATE TABLE "DND"."SUMMONS" (
    "SUMMONS_ID" bigserial NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "IMAGE_ID" bigint NOT NULL,
    "NAME" text NOT NULL,
    CONSTRAINT "Summons_image_id_not_null" NOT NULL "IMAGE_ID",
    CONSTRAINT "Summons_name_not_null" NOT NULL "NAME",
    CONSTRAINT "Summons_pkey" PRIMARY KEY ("SUMMONS_ID"),
    CONSTRAINT "Summons_player_id_not_null" NOT NULL "PLAYER_ID",
    CONSTRAINT "Summons_summons_id_not_null" NOT NULL "SUMMONS_ID"
);
ALTER TABLE "DND"."SUMMONS" ADD CONSTRAINT "Summons_player_id_fkey" FOREIGN KEY ("PLAYER_ID") REFERENCES "DND"."PLAYER"("USER_ID");

CREATE TABLE "DND"."MAP" (
    "ID" bigserial NOT NULL,
    "IMAGE_ID" bigint NOT NULL,
    "NAME" text NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "IS_DELETED" bool DEFAULT false NOT NULL,
    CONSTRAINT "Map_id_not_null" NOT NULL "ID",
    CONSTRAINT "Map_image_id_not_null" NOT NULL "IMAGE_ID",
    CONSTRAINT "Map_is_deleted_not_null" NOT NULL "IS_DELETED",
    CONSTRAINT "Map_name_not_null" NOT NULL "NAME",
    CONSTRAINT "Map_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "Map_player_id_not_null" NOT NULL "PLAYER_ID"
);
ALTER TABLE "DND"."MAP" ADD CONSTRAINT "Map_image_id_fkey" FOREIGN KEY ("IMAGE_ID") REFERENCES "DND"."IMAGE_CATALOG"("IMG_CATALOG_ID");

CREATE TABLE "DND"."SAVE_HISTORY" (
    "ID" bigserial NOT NULL,
    "DATE" timestamptz NOT NULL,
    "MAP" bigint NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "PLAYER_SIZE" bigint DEFAULT 25 NOT NULL,
    CONSTRAINT "Save_History_date_not_null" NOT NULL "DATE",
    CONSTRAINT "Save_History_id_not_null" NOT NULL "ID",
    CONSTRAINT "Save_History_map_not_null" NOT NULL "MAP",
    CONSTRAINT "Save_History_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "Save_History_player_id_not_null" NOT NULL "PLAYER_ID",
    CONSTRAINT "Save_History_player_size_not_null" NOT NULL "PLAYER_SIZE"
);
ALTER TABLE "DND"."SAVE_HISTORY" ADD CONSTRAINT "Save_History_map_fkey" FOREIGN KEY ("MAP") REFERENCES "DND"."MAP"("ID");
ALTER TABLE "DND"."SAVE_HISTORY" ADD CONSTRAINT "Save_History_player_id_fkey" FOREIGN KEY ("PLAYER_ID") REFERENCES "DND"."PLAYER"("USER_ID");

CREATE TABLE "DND"."ENEMY_MOVEMENT_HISTORY" (
    "ID" bigserial NOT NULL,
    "HISTORY_ID" bigint NOT NULL,
    "SIZE" bigint DEFAULT 25 NULL,
    "ENEMY_ID" bigint NOT NULL,
    "POSITION_LAT" numeric NOT NULL,
    "POSITION_LNG" numeric NOT NULL,
    "INITIATIVE" int DEFAULT 0 NOT NULL,
    "HEALTH" bigint DEFAULT 1 NOT NULL,
    "TOTAL_HEALTH" bigint DEFAULT 1 NOT NULL,
    "DEATH_SAVES" int DEFAULT 0 NOT NULL,
    "LIFE_SAVES" int DEFAULT 0 NOT NULL,
    "IS_VISIBLE" bool DEFAULT true NOT NULL,
    "STATUSES" _text DEFAULT '{}'::text[] NOT NULL,
    "SIZE_CATEGORY" text DEFAULT 'MEDIUM'::text NOT NULL,
    CONSTRAINT "Enemy_Movement_History_death_saves_not_null" NOT NULL "DEATH_SAVES",
    CONSTRAINT "Enemy_Movement_History_enemy_id_not_null" NOT NULL "ENEMY_ID",
    CONSTRAINT "Enemy_Movement_History_health_not_null" NOT NULL "HEALTH",
    CONSTRAINT "Enemy_Movement_History_history_id_not_null" NOT NULL "HISTORY_ID",
    CONSTRAINT "Enemy_Movement_History_id_not_null" NOT NULL "ID",
    CONSTRAINT "Enemy_Movement_History_initiative_not_null" NOT NULL "INITIATIVE",
    CONSTRAINT "Enemy_Movement_History_is_visible_not_null" NOT NULL "IS_VISIBLE",
    CONSTRAINT "Enemy_Movement_History_life_saves_not_null" NOT NULL "LIFE_SAVES",
    CONSTRAINT "Enemy_Movement_History_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "Enemy_Movement_History_position_lat_not_null" NOT NULL "POSITION_LAT",
    CONSTRAINT "Enemy_Movement_History_position_lng_not_null" NOT NULL "POSITION_LNG",
    CONSTRAINT "Enemy_Movement_History_size_category_not_null" NOT NULL "SIZE_CATEGORY",
    CONSTRAINT "Enemy_Movement_History_statuses_not_null" NOT NULL "STATUSES",
    CONSTRAINT "Enemy_Movement_History_total_health_not_null" NOT NULL "TOTAL_HEALTH"
);
ALTER TABLE "DND"."ENEMY_MOVEMENT_HISTORY" ADD CONSTRAINT "Enemy_Movement_History_enemy_id_fkey" FOREIGN KEY ("ENEMY_ID") REFERENCES "DND"."ENEMY"("ENEMY_ID");
ALTER TABLE "DND"."ENEMY_MOVEMENT_HISTORY" ADD CONSTRAINT "Enemy_Movement_History_history_id_fkey" FOREIGN KEY ("HISTORY_ID") REFERENCES "DND"."SAVE_HISTORY"("ID");

CREATE TABLE "DND"."INITIATIVE_HISTORY" (
    "ID" bigserial NOT NULL,
    "HISTORY_ID" bigint NOT NULL,
    "INITIATIVE_INDEX" bigint DEFAULT 0 NOT NULL,
    CONSTRAINT "Initiative_History_history_id_not_null" NOT NULL "HISTORY_ID",
    CONSTRAINT "Initiative_History_id_not_null" NOT NULL "ID",
    CONSTRAINT "Initiative_History_initiative_index_not_null" NOT NULL "INITIATIVE_INDEX",
    CONSTRAINT "Initiative_History_pkey" PRIMARY KEY ("ID")
);
ALTER TABLE "DND"."INITIATIVE_HISTORY" ADD CONSTRAINT "Initiative_History_history_id_fkey" FOREIGN KEY ("HISTORY_ID") REFERENCES "DND"."SAVE_HISTORY"("ID");

CREATE TABLE "DND"."PLAYER_MOVEMENT_HISTORY" (
    "PMH_ID" bigserial NOT NULL,
    "HISTORY_ID" bigint NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "POSITION_LAT" numeric NOT NULL,
    "POSITION_LNG" numeric NOT NULL,
    "INITIATIVE" int DEFAULT 0 NOT NULL,
    "HEALTH" bigint DEFAULT 1 NOT NULL,
    "TOTAL_HEALTH" bigint DEFAULT 1 NOT NULL,
    "DEATH_SAVES" int DEFAULT 0 NOT NULL,
    "LIFE_SAVES" int DEFAULT 0 NOT NULL,
    "STATUSES" _text DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT "Player_Movement_History_death_saves_not_null" NOT NULL "DEATH_SAVES",
    CONSTRAINT "Player_Movement_History_health_not_null" NOT NULL "HEALTH",
    CONSTRAINT "Player_Movement_History_history_id_not_null" NOT NULL "HISTORY_ID",
    CONSTRAINT "Player_Movement_History_initiative_not_null" NOT NULL "INITIATIVE",
    CONSTRAINT "Player_Movement_History_life_saves_not_null" NOT NULL "LIFE_SAVES",
    CONSTRAINT "Player_Movement_History_pkey" PRIMARY KEY ("PMH_ID"),
    CONSTRAINT "Player_Movement_History_player_id_not_null" NOT NULL "PLAYER_ID",
    CONSTRAINT "Player_Movement_History_pmh_id_not_null" NOT NULL "PMH_ID",
    CONSTRAINT "Player_Movement_History_position_lat_not_null" NOT NULL "POSITION_LAT",
    CONSTRAINT "Player_Movement_History_position_lng_not_null" NOT NULL "POSITION_LNG",
    CONSTRAINT "Player_Movement_History_statuses_not_null" NOT NULL "STATUSES",
    CONSTRAINT "Player_Movement_History_total_health_not_null" NOT NULL "TOTAL_HEALTH"
);
ALTER TABLE "DND"."PLAYER_MOVEMENT_HISTORY" ADD CONSTRAINT "Player_Movement_History_history_id_fkey" FOREIGN KEY ("HISTORY_ID") REFERENCES "DND"."SAVE_HISTORY"("ID");
ALTER TABLE "DND"."PLAYER_MOVEMENT_HISTORY" ADD CONSTRAINT "Player_Movement_History_player_id_fkey" FOREIGN KEY ("PLAYER_ID") REFERENCES "DND"."PLAYER"("USER_ID");

CREATE TABLE "DND"."SUMMONS_HISTORY" (
    "HISTORY_ID" bigint NOT NULL,
    "SIZE" bigint DEFAULT 25 NULL,
    "POSITION_LAT" numeric NOT NULL,
    "POSITION_LNG" numeric NOT NULL,
    "HEALTH" bigint NOT NULL,
    "TOTAL_HEALTH" bigint NOT NULL,
    "DEATH_SAVES" int NOT NULL,
    "LIFE_SAVES" int NOT NULL,
    "IS_VISIBLE" bool NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "STATUSES" _text NOT NULL,
    "ID" bigserial NOT NULL,
    "SUMMONS_ID" int8 NOT NULL,
    "SIZE_CATEGORY" text DEFAULT 'MEDIUM'::text NOT NULL,
    CONSTRAINT "Summons_History_death_saves_not_null" NOT NULL "DEATH_SAVES",
    CONSTRAINT "Summons_History_health_not_null" NOT NULL "HEALTH",
    CONSTRAINT "Summons_History_history_id_not_null" NOT NULL "HISTORY_ID",
    CONSTRAINT "Summons_History_id_not_null" NOT NULL "ID",
    CONSTRAINT "Summons_History_is_visible_not_null" NOT NULL "IS_VISIBLE",
    CONSTRAINT "Summons_History_life_saves_not_null" NOT NULL "LIFE_SAVES",
    CONSTRAINT "Summons_History_pkey" PRIMARY KEY ("ID"),
    CONSTRAINT "Summons_History_player_id_not_null" NOT NULL "PLAYER_ID",
    CONSTRAINT "Summons_History_position_lat_not_null" NOT NULL "POSITION_LAT",
    CONSTRAINT "Summons_History_position_lng_not_null" NOT NULL "POSITION_LNG",
    CONSTRAINT "Summons_History_size_category_not_null" NOT NULL "SIZE_CATEGORY",
    CONSTRAINT "Summons_History_statuses_not_null" NOT NULL "STATUSES",
    CONSTRAINT "Summons_History_summons_id_not_null" NOT NULL "SUMMONS_ID",
    CONSTRAINT "Summons_History_total_health_not_null" NOT NULL "TOTAL_HEALTH"
);
ALTER TABLE "DND"."SUMMONS_HISTORY" ADD CONSTRAINT "Summons_History_history_id_fkey" FOREIGN KEY ("HISTORY_ID") REFERENCES "DND"."SAVE_HISTORY"("ID");
ALTER TABLE "DND"."SUMMONS_HISTORY" ADD CONSTRAINT "Summons_History_player_id_fkey" FOREIGN KEY ("PLAYER_ID") REFERENCES "DND"."PLAYER"("USER_ID");
ALTER TABLE "DND"."SUMMONS_HISTORY" ADD CONSTRAINT "Summons_History_summons_id_fkey" FOREIGN KEY ("SUMMONS_ID") REFERENCES "DND"."SUMMONS"("SUMMONS_ID");

CREATE TABLE "DND"."DRAWING_TYPE" (
    "ID" bigint NOT NULL,
    "NAME" varchar NOT NULL,
    CONSTRAINT "drawing_type_NAME_not_null" NOT NULL "NAME",
    CONSTRAINT drawing_type_id_not_null NOT NULL "ID",
    CONSTRAINT drawing_type_pk PRIMARY KEY ("ID")
);
INSERT INTO "DND"."DRAWING_TYPE" ("ID", "NAME") VALUES(1, 'FREE');
INSERT INTO "DND"."DRAWING_TYPE" ("ID", "NAME") VALUES(2, 'CIRCLE');
INSERT INTO "DND"."DRAWING_TYPE" ("ID", "NAME") VALUES(3, 'ARC');
INSERT INTO "DND"."DRAWING_TYPE" ("ID", "NAME") VALUES(4, 'CUBE');
INSERT INTO "DND"."DRAWING_TYPE" ("ID", "NAME") VALUES(5, 'BEAM');

CREATE TABLE "DND"."DRAWING_HISTORY" (
    "ID" uuid NOT NULL DEFAULT gen_random_uuid(),
    "HISTORY_ID" bigint NOT NULL,
    "PLAYER_ID" text NOT NULL,
    "TYPE" int NOT NULL,
    "DATA" text NOT NULL,
    CONSTRAINT "drawing_history_DATA_not_null" NOT NULL "DATA",
    CONSTRAINT "drawing_history_TYPE_not_null" NOT NULL "TYPE",
    CONSTRAINT drawing_history_history_id_not_null NOT NULL "HISTORY_ID",
    CONSTRAINT drawing_history_id_not_null NOT NULL "ID",
    CONSTRAINT drawing_history_pk PRIMARY KEY ("ID"),
    CONSTRAINT drawing_history_player_id_not_null NOT NULL "PLAYER_ID"
);
ALTER TABLE "DND"."DRAWING_HISTORY" ADD CONSTRAINT drawing_history_drawing_type_fk FOREIGN KEY ("TYPE") REFERENCES "DND"."DRAWING_TYPE"("ID");
