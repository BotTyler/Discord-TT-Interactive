import { ArcDrawing, BeamDrawing, CircleDrawing, CubeDrawing, LineDrawing } from "../../../src/shared/DrawingInterface";
import { mLatLng } from "../../../src/shared/PositionInterface";
import { Player } from "../../../src/shared/Player";
import React from "react";
import { useAuthenticatedContext } from "../useAuthenticatedContext";
import { Summons } from "../../shared/Summons";
import SummonsElementHandler from "./SummonsElementHandler";
import { CharacterStatus } from "../../shared/StatusTypes";
import { Callbacks } from "@colyseus/schema";

// this class def can be simpler
export default function PlayerElementHandler({ player, onValueChanged }: { player: Player; onValueChanged: (field: string, value: unknown) => void }) {
  const [userId, setUserId] = React.useState<string>(player.userId);
  const [avatar, setAvatar] = React.useState<string>(player.avatarUri);
  const [name, setName] = React.useState<string>(player.name);
  const [sessionId, setSessionId] = React.useState<string>(player.sessionId);
  const [isHost, setIsHost] = React.useState<boolean>(player.isHost);
  const [color, setColor] = React.useState<string>(player.color);
  const [initiative, setInitiative] = React.useState<number>(player.initiative);
  const [position, setPosition] = React.useState<mLatLng>(player.position);
  const [toPosition, setToPosition] = React.useState<mLatLng[]>([]);
  const [health, setHealth] = React.useState<number>(player.health);
  const [totalHealth, setTotalHealth] = React.useState<number>(player.totalHealth);
  const [deathSaves, setDeathSaves] = React.useState<number>(player.deathSaves);
  const [lifeSaves, setLifeSaves] = React.useState<number>(player.lifeSaves);
  const [drawings, setDrawings] = React.useState<LineDrawing[]>([]);
  const [cubeDrawings, setCubeDrawings] = React.useState<CubeDrawing[]>([]);
  const [circleDrawings, setCircleDrawings] = React.useState<CircleDrawing[]>([]);
  const [arcDrawings, setArcDrawings] = React.useState<ArcDrawing[]>([]);
  const [beamDrawing, setBeamDrawing] = React.useState<BeamDrawing[]>([]);
  const [isConnected, setConnected] = React.useState<boolean>(player.isConnected);
  const [statuses, setStatuses] = React.useState<CharacterStatus[]>(player.statuses);
  const [mousePosition, setMousePosition] = React.useState<mLatLng>(player.mousePosition);

  const [summons, setSummons] = React.useState<Summons[]>(player.summons);

  const authContext = useAuthenticatedContext();

  // below effects are used to emit events when the value is finalized
  const emitFieldChangeEvent = (field: string, value: any) => {
    onValueChanged(field, value);
    const event = new CustomEvent(`update-${userId}-${field}`, {
      detail: { val: value },
    });
    window.dispatchEvent(event);
  };

  React.useEffect(() => {
    emitFieldChangeEvent("userId", userId);
  }, [userId]);
  React.useEffect(() => {
    emitFieldChangeEvent("avatarUri", avatar);
  }, [avatar]);
  React.useEffect(() => {
    emitFieldChangeEvent("name", name);
  }, [name]);
  React.useEffect(() => {
    emitFieldChangeEvent("sessionId", sessionId);
  }, [sessionId]);
  React.useEffect(() => {
    emitFieldChangeEvent("isHost", isHost);
  }, [isHost]);
  React.useEffect(() => {
    emitFieldChangeEvent("color", color);
  }, [color]);
  React.useEffect(() => {
    // 2 events need to be fired so that the initiative list handler can update
    const event = new CustomEvent(`PlayersInitiativeChange`, {
      detail: { val: `PlayersChanged` },
    });
    window.dispatchEvent(event);
    emitFieldChangeEvent("initiative", initiative);
  }, [initiative]);
  React.useEffect(() => {
    emitFieldChangeEvent("position", position);
  }, [position]);
  React.useEffect(() => {
    emitFieldChangeEvent("toPosition", toPosition);
  }, [toPosition]);
  React.useEffect(() => {
    emitFieldChangeEvent("drawings", drawings);
  }, [drawings]);
  React.useEffect(() => {
    emitFieldChangeEvent("cubeDrawing", cubeDrawings);
  }, [cubeDrawings]);
  React.useEffect(() => {
    emitFieldChangeEvent("circleDrawing", circleDrawings);
  }, [circleDrawings]);
  React.useEffect(() => {
    emitFieldChangeEvent("arcDrawing", arcDrawings);
  }, [arcDrawings]);
  React.useEffect(() => {
    emitFieldChangeEvent("beamDrawing", beamDrawing);
  }, [beamDrawing]);
  React.useEffect(() => {
    emitFieldChangeEvent("health", health);
  }, [health]);
  React.useEffect(() => {
    emitFieldChangeEvent("totalHealth", totalHealth);
  }, [totalHealth]);
  React.useEffect(() => {
    emitFieldChangeEvent("deathSaves", deathSaves);
  }, [deathSaves]);
  React.useEffect(() => {
    emitFieldChangeEvent("lifeSaves", lifeSaves);
  }, [lifeSaves]);
  React.useEffect(() => {
    emitFieldChangeEvent("isConnected", isConnected);
  }, [isConnected]);
  React.useEffect(() => {
    emitFieldChangeEvent("statuses", statuses);
  }, [statuses]);
  React.useEffect(() => {
    emitFieldChangeEvent("summons", summons);
  }, [summons]);
  React.useEffect(() => {
    emitFieldChangeEvent("mousePosition", mousePosition);
  }, [mousePosition]);

  React.useEffect(() => {
    if (authContext.room === null) return;
    const roomCallbacks = Callbacks.get(authContext.room);

    console.info("Setting up listeners for", player);
    // set all listeners with the colyseus backend
    const userIdListener = roomCallbacks.listen(player, "userId", (value: string) => {
      setUserId(value);
    });
    const avatarListener = roomCallbacks.listen(player, "avatarUri", (value: string) => {
      setAvatar(value);
    });
    const nameListener = roomCallbacks.listen(player, "name", (value: string) => {
      setName(value);
    });
    const sessionIdListener = roomCallbacks.listen(player, "sessionId", (value: string) => {
      setSessionId(value);
    });
    const isHostListener = roomCallbacks.listen(player, "isHost", (value: boolean) => {
      setIsHost(value);
    });
    const colorListener = roomCallbacks.listen(player, "color", (value: string) => {
      setColor(value);
    });
    const initiativeListener = roomCallbacks.listen(player, "initiative", (value: number) => {
      setInitiative(value);
    });
    const positionListener = roomCallbacks.listen(player, "position", (value: mLatLng) => {
      setPosition(value);
    });
    const toPositionListener = roomCallbacks.listen(player, "toPosition", (value: mLatLng[]) => {
      setToPosition(value);
    });
    const healthListener = roomCallbacks.listen(player, "health", (value: number) => {
      setHealth(value);
    });
    const totalHealthListener = roomCallbacks.listen(player, "totalHealth", (value: number) => {
      setTotalHealth(value);
    });
    const deathSavesListener = roomCallbacks.listen(player, "deathSaves", (value: number) => {
      setDeathSaves(value);
    });
    const lifeSavesListener = roomCallbacks.listen(player, "lifeSaves", (value: number) => {
      setLifeSaves(value);
    });

    const drawingsAdd = roomCallbacks.onAdd(player, "drawings", (value: LineDrawing) => {
      setDrawings((prev) => {
        return [...prev, value];
      });
    });
    const drawingsRemove = roomCallbacks.onRemove(player, "drawings", (value: LineDrawing) => {
      setDrawings((prev) => {
        return prev.filter(x => x.id !== value.id);
      });
    });

    const cubeAdd = roomCallbacks.onAdd(player, "cubeDrawing", (value: CubeDrawing) => {
      console.log("adding cube", value);
      setCubeDrawings((prev) => {
        return [...prev, value];
      });
    });
    const cubeRemove = roomCallbacks.onRemove(player, "cubeDrawing", (value: CubeDrawing) => {
      console.log("removing cube", value);
      setCubeDrawings((prev) => {
        return prev.filter(x => x.id !== value.id);
      });
    });

    const circleAdd = roomCallbacks.onAdd(player, "circleDrawing", (value: CircleDrawing) => {
      setCircleDrawings((prev) => {
        return [...prev, value];
      });
    });
    const circleRemove = roomCallbacks.onRemove(player, "circleDrawing", (value: CircleDrawing) => {
      setCircleDrawings((prev) => {
        return prev.filter(x => x.id !== value.id);
      });
    });

    const arcAdd = roomCallbacks.onAdd(player, "arcDrawing", (value: ArcDrawing) => {
      setArcDrawings((prev) => {
        return [...prev, value];
      });
    });
    const arcRemove = roomCallbacks.onRemove(player, "arcDrawing", (value: ArcDrawing) => {
      setArcDrawings((prev) => {
        return prev.filter(x => x.id !== value.id);
      });
    });

    const beamAdd = roomCallbacks.onAdd(player, "beamDrawing", (value: BeamDrawing) => {
      setBeamDrawing((prev) => {
        return [...prev, value];
      });
    });
    const beamRemove = roomCallbacks.onRemove(player, "beamDrawing", (value: BeamDrawing) => {
      setBeamDrawing((prev) => {
        return prev.filter(x => x.id !== value.id);
      });
    });

    const connectionListener = roomCallbacks.listen(player, "isConnected", (value: boolean) => {
      setConnected(value);
    });
    const statusesListener = roomCallbacks.listen(player, "statuses", (value: CharacterStatus[]) => {
      setStatuses([...value]);
    });
    const summonsListener = roomCallbacks.listen(player, "summons", (value: Summons[]) => {
      setSummons([...value]);
      // setConnectedSummons([...value]);
    });
    const mousePositionListener = roomCallbacks.listen(player, "mousePosition", (value: mLatLng) => {
      setMousePosition(value);
    });


    return () => {
      userIdListener();
      avatarListener();
      nameListener();
      sessionIdListener();
      isHostListener();
      colorListener();
      initiativeListener();
      positionListener();
      toPositionListener();
      healthListener();
      totalHealthListener();
      deathSavesListener();
      lifeSavesListener();

      drawingsAdd();
      drawingsRemove();
      cubeAdd();
      cubeRemove();
      circleAdd();
      circleRemove();
      arcAdd();
      arcRemove();
      beamAdd();
      beamRemove();

      connectionListener();
      statusesListener();
      summonsListener();
      mousePositionListener();
    };
  }, [authContext.room, player]);
  return <>
    {summons.map((item: Summons) => {
      return <SummonsElementHandler summon={item} key={`Player-${userId}-Summon-${item.id}`} />
    })}
  </>;
}
