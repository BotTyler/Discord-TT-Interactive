import { ArcDrawing } from "../../../../../src/shared/DrawingInterface";
import { Player } from "../../../../../src/shared/Player";
import { LatLng } from "leaflet";
import { useEffect, useState } from "react";
import { Tools, useGameToolContext } from "../../../../ContextProvider/GameToolProvider";
import { usePlayers } from "../../../../ContextProvider/PlayersContext/PlayersContext";
import { useAuthenticatedContext } from "../../../../ContextProvider/useAuthenticatedContext";
import Arc from "./Arc";

/**
 * React Component that displays all lines from a player that are registered with the server.
 * If looking to draw lines look into DrawLine.tsx component.
 */
export default function DisplayArc({ player }: { player: Player }) {
  const players = usePlayers();
  const toolContext = useGameToolContext();
  const authContext = useAuthenticatedContext();

  const [arcs, setArcs] = useState<ArcDrawing[]>(players.getPlayer(player.userId)!.arcDrawing);
  const [color, setColor] = useState<string>(player.color);
  useEffect(() => {
    const setValue = (value: any) => {
      setArcs(value.detail.val);
    };
    const handleColorChange = (val: any) => {
      setColor(val.detail.val);
    };
    window.addEventListener(`update-${player.userId}-color`, handleColorChange);
    window.addEventListener(`update-${player.userId}-arcDrawing`, setValue);
    return () => {
      window.removeEventListener(`update-${player.userId}-color`, handleColorChange);
      window.removeEventListener(`update-${player.userId}-arcDrawing`, setValue);
    };
  }, []);

  const handleRemove = (id: string) => {
    if (authContext.room === null) return;
    switch (toolContext.curTool) {
      case Tools.DELETE:
        authContext.room.send("removeArc", { playerId: player.userId, id: id });
        break;
      default:
        console.log("Nothing to handle");
    }
  };

  return arcs.map((arc: ArcDrawing) => {
    return <Arc
      key={`ArcDraw-${player.userId}-${arc.id}`}
      center={new LatLng(arc.center.lat, arc.center.lng)}
      toLocation={new LatLng(arc.toLocation.lat, arc.toLocation.lng)}
      angle={arc.angle}
      color={color}
      removeCallback={() => handleRemove(arc.id)}
    />;
  })
}
