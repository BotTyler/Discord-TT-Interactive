import { auth, JWT } from "@colyseus/auth";
import config from "@colyseus/tools";
import { WebSocketTransport } from "@colyseus/ws-transport";
import cookieParser from "cookie-parser";
import { randomUUID, UUID } from "crypto";
import express from "express";
import multer from "multer";
import { Metadata } from "sharp";
import { ImageCatalogDAO, ImageCatalogDB } from "./Database/Tables/ImageCatalogDB";
import { logger } from "./logger/logger";
import { StateHandlerRoom } from "./rooms/StateHandlerRoom";
import { s3Storage } from "./S3/DndS3Client";
import { GAME_NAME } from "./shared/Constants";
import {
  AuthenticationDetail,
  IDiscordGuildsMembersResource,
  IDiscordUserResource,
  JwtDetailPayload,
  UserDetail,
} from "./shared/UserDetails";
import { getUserAvatarUrl, getUserDisplayName } from "./Util/DiscordAuthenticationUtils";
import { SanitizeImage } from "./Util/ImageUtil";
import { sanitize, ValidateAllInputs, ValidationInputType } from "./Util/Utils";

const MAX_UPLOAD_BYTES: number = 100 * 1024 * 1024;
const MAX_PAYLOAD_SIZE: number = 1024 * 1000;
const TOKEN_TTL_SECONDS = 60 * 60 * 1; // 1 hour refreshes
const CREATE_EXP = () => Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;

export default config({
  options: {
    // transport: new uWebSocketsTransport(),
    // driver: new RedisDriver(),
    // presence: new RedisPresence(),
  },
  initializeGameServer: (gameServer) => {
    logger.info({ gameName: GAME_NAME }, "Initializing Game Server");
    gameServer
      .define(GAME_NAME, StateHandlerRoom)
      // filterBy allows us to call joinOrCreate and then hold one game per channel
      // https://discuss.colyseus.io/topic/345/is-it-possible-to-run-joinorcreatebyid/3
      .filterBy(["channelId"]);
  },
  initializeTransport: function (opts) {
    logger.info({ opts: opts, payload_size: MAX_PAYLOAD_SIZE }, "Initializing Transport");
    return new WebSocketTransport({
      ...opts,
      maxPayload: MAX_PAYLOAD_SIZE, // TODO: too lazy to change this right now. This needs to limit the amount of data to the client to prevent crashes.
    });
  },

  initializeExpress: (app) => {
    logger.info("Starting Express server");
    app.use(express.json()); // Required for serialization of endpoints
    app.use(cookieParser());
    app.use(auth.prefix, auth.routes());

    const storage = multer.memoryStorage(); // Store files in memory
    logger.info({ maxUploadBytes: MAX_UPLOAD_BYTES }, "Setting up Multer");
    const upload = multer({
      storage: storage,
      limits: {
        fileSize: MAX_UPLOAD_BYTES,
        files: 1,
      },
    });

    async function imageAuth(req: any, res: any, next: any) {
      try {
        const payload: any = await JWT.verify(req.cookies.session); // requires cookie-parser
        req.auth = payload;
        next();
      } catch {
        res.sendStatus(401);
      }
    }
    // Fetch token from developer portal and return to the embedded app
    app.post("/token", async (req, res): Promise<void> => {
      logger.info("Received request for token");
      const body: any = req.body ?? null;
      if (body === null) {
        logger.warn("Token request with no body");
        res.status(400).send({ data: null, message: "Incorrect parameters" });
        return;
      }
      const code: string | null = sanitize(body.code) ?? null;
      const guildId: string | null = sanitize(body.guildId) ?? null;
      if (code === null || guildId === null || code.length === 0 || guildId.length === 0) {
        logger.warn("User access code not provided");
        res.status(400).send({ data: null, message: "Incorrect parameters" });
        return;
      }

      try {
        /*
          ======================================
          Get oauth2 token for discord
          ======================================
        */
        logger.info({ guild: guildId }, "Attempting to retrieve access token...");
        const access_token: string = await fetch(`https://discord.com/api/oauth2/token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            client_id: process.env.VITE_CLIENT_ID,
            client_secret: process.env.CLIENT_SECRET,
            grant_type: "authorization_code",
            code: code,
          }),
        })
          .then((value: Response): Promise<{ access_token: string }> => value.json())
          .then((json: { access_token: string }): string => json.access_token);

        /*
        ====================================================================
        Retrieve user data from Discord API
        https://discord.com/developers/docs/resources/user#user-object
        ====================================================================
        */
        logger.info({ guildId: guildId }, "Attempting to retrieve player information...");
        const discordUserProfile: IDiscordUserResource = await (
          await fetch(`https://discord.com/api/users/@me`, {
            method: "GET",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              Authorization: `Bearer ${access_token}`,
            },
          })
        )
          .json()
          .then((value: any): IDiscordUserResource => {
            return value as IDiscordUserResource;
          });

        /*
        ====================================================================
        Retrieve current guild data from Discord API
        ====================================================================
        */
        logger.info(
          { userId: discordUserProfile.id, name: discordUserProfile.username },
          "Attempting to gather current guild information...",
        );
        const discordGuild: IDiscordGuildsMembersResource = await fetch(
          `https://discord.com/api/users/@me/guilds/${guildId}/member`,
          {
            method: "get",
            headers: { Authorization: `Bearer ${access_token}` },
          },
        )
          .then(async (j) => j.json())
          .catch((e) => {
            logger.error({ err: e }, "Failed to gather guild information");
            return null;
          });

        /*
          =================================================================
          Construct User Details
          =================================================================
        */
        logger.info(
          { userId: discordUserProfile.id, name: discordUserProfile.username },
          "Data retrieval complete. Constructing user profile...",
        );

        const userDeatil: UserDetail = {
          id: discordUserProfile.id,
          name: getUserDisplayName(discordGuild, discordUserProfile),
          avatar_uri: getUserAvatarUrl(discordGuild, discordUserProfile),
          discriminator: discordUserProfile.discriminator,
        };

        const jwtExp: number = CREATE_EXP();
        const jwtDetail: JwtDetailPayload = {
          ...userDeatil,
          exp: jwtExp,
        };

        const jwt: string = await JWT.sign(jwtDetail);
        res.cookie("session", jwt, {
          httpOnly: true,
          secure: true,
          sameSite: "none",
          partitioned: true,
          domain: process.env.COOKIE_DOMAIN, // `${clientId}.discordsays.com` in production
          path: "/",
          maxAge: (jwtExp - Math.floor(Date.now() / 1000)) * 1000, // cookie and JWT expire together
        });
        const authDetail: AuthenticationDetail = {
          user: userDeatil,
          access_token: access_token,
          exp: jwtExp,
        };
        res.send(authDetail);
      } catch (e: any) {
        logger.error({ err: e }, "Unexpected Error");
        res.status(401).send(null);
      }
    });

    // app.post("/token/refresh", auth.middleware(), async (req: any, res: any) => {
    app.post("/token/refresh", imageAuth, async (req: any, res: any) => {
      const { id, name, avatar_uri, discriminator } = req.auth;
      const jwtExp: number = CREATE_EXP();
      const userDeatil: JwtDetailPayload = {
        id: id,
        name: name,
        avatar_uri: avatar_uri,
        discriminator: discriminator,
        exp: jwtExp,
      };
      const jwt: string = await JWT.sign(userDeatil);
      res.cookie("session", jwt, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        partitioned: true,
        domain: process.env.COOKIE_DOMAIN, // `${clientId}.discordsays.com` in production
        path: "/",
        maxAge: (jwtExp - Math.floor(Date.now() / 1000)) * 1000, // cookie and JWT expire together
      });
      res.status(200).send({ exp: jwtExp });
    });

    app.get(
      "/getImage/:userId/images/:imageName",
      imageAuth,
      async (req: any, res: any): Promise<any> => {
        try {
          const fileName = req.params.imageName;
          const userId = req.params.userId;
          logger.info(
            { auth: auth, fileName: fileName, userId: userId },
            "Attempting to gather image...",
          );

          if (!fileName) {
            logger.warn({ fileName: fileName, userId: userId }, "fileName is Null");
            // return res.status(400).json({ error: "File name is required" });
            return res.redirect(302, "/Assets/404.jpg");
          }

          const key: string = `${userId}/images/${fileName}`;
          if (!(await s3Storage.exists(key))) {
            logger.error(
              { fileName: fileName, userId: userId },
              "User tried to find an object that does not exist",
            );
            // return res.status(404).json({ error: "Asset does not exist" });
            return res.redirect(302, "/Assets/404.jpg");
          }

          const expiresIn: number = 3600;
          const localSignedUrl: string = await s3Storage.getDownloadUrl(key, expiresIn);
          const nginxCompatibleUrl: URL = new URL(localSignedUrl);

          // Prefix the path with /s3/ so nginx knows how to route the request.
          // This s3 will be removed by nginx to make sure the signature of the signed url stays intact.
          nginxCompatibleUrl.pathname = `/s3${nginxCompatibleUrl.pathname}`;
          logger.info(
            { resource: nginxCompatibleUrl.toString() },
            "Redirecting user to image resource.",
          );

          res.setHeader("Cache-Control", "private, max-age=300");
          res.redirect(302, nginxCompatibleUrl.toString());
        } catch (e: any) {
          logger.error({ err: e }, "Unexpected Error");
          res.destroy(e);
        }
      },
    );

    app.delete("/deleteItem/images", imageAuth, async (req: any, res: any): Promise<any> => {
      try {
        if (req.body === null) throw new Error("Empty Body");
        // const userId = req.params.userId;
        const userId: string = req.auth.id;
        logger.info({ user: userId, body: req.body }, "Attempting to delete image...");

        const inputList: ValidationInputType[] = [
          { name: "image_location", type: "string", PostProcess: undefined },
        ];

        const validateParams: {
          image_location: string;
        } = ValidateAllInputs(req.body, inputList);

        // Update the database to remove the image from image_catalog
        const result: number =
          await ImageCatalogDB.getInstance().deleteImageByPlayerIdAndImageLocation(
            userId,
            validateParams.image_location,
          );

        if (result !== 1) {
          logger.warn(
            { auth: auth, userId: userId, image_location: validateParams.image_location },
            "Failed to delete image",
          );
          res.status(404).send();
          return;
        }

        // Image was found in the database, lets use this information to remove the item from S3.
        await s3Storage.delete(validateParams.image_location);

        res.status(200).send();
      } catch (e: any) {
        logger.error({ err: e }, "Error when deleting image");
        res.destroy(e);
      }
    });

    app.post(
      "/uploadImage/:userId",
      // auth.middleware(),
      imageAuth,
      upload.single("image"),
      async (req: any, res: any): Promise<any> => {
        // const userId: string = req.params.userId as string;
        const userId: string = req.auth.id;
        const imageId: UUID = randomUUID();
        logger.info(
          { auth: auth, userId: userId, imageId: imageId },
          "Attempting to upload resource",
        );
        if (!req.file) {
          logger.warn({ userId: userId, imageId: imageId }, "No file found for upload");
          return res.status(400).send("No file uploaded.");
        }

        const name: string = sanitize(req.file!.originalname);
        try {
          logger.info(
            { userId: userId, fileName: name, imageId: imageId },
            "Cleaning image for storage",
          );
          const cleanedImage: { buffer: Buffer; metadata: Metadata } = await SanitizeImage(
            imageId,
            req.file.buffer,
          );

          const filePath = `${userId}/images/${imageId}`;

          logger.info(
            { userId: userId, file: filePath, imageId: imageId },
            "Storing Image details in DB...",
          );
          await ImageCatalogDB.getInstance().create(
            new ImageCatalogDAO(
              userId,
              filePath,
              cleanedImage.metadata.width,
              cleanedImage.metadata.height!,
              name,
            ),
          );

          logger.info(
            { userId: userId, file: filePath, imageId: imageId },
            "Uploading file to S3...",
          );
          await s3Storage.upload(filePath, cleanedImage.buffer, "image/webp", { owner: userId });

          const response = {
            path: filePath,
            name: name,
          };
          logger.info({ userId: userId, response: response, imageId: imageId }, "Upload complete!");
          res.status(200).send(response);
        } catch (err: any) {
          logger.error({ err: err, imageId: imageId }, "Unexpected Error");
          res.destroy(err);
        }
      },
    );

    // If all else fails go here.
    app.use(imageAuth, (req, res) => {
      logger.error(
        { auth: auth, method: req.method, url: req.originalUrl },
        "Verify the url of the request is going to the correct destination.",
      );
      res.status(404).json({
        error: "NOT FOUND",
        message: `Cannot ${req.method} ${req.originalUrl}`,
      });
    });
  },

  beforeListen: () => {
    /**
     * Before before gameServer.listen() is called.
     */
    logger.info("Making sure S3 bucket exist");
    s3Storage.ensureBucket();
  },
});
