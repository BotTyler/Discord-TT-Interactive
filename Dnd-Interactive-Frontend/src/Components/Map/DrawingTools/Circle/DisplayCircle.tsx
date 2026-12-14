import { LatLng } from "leaflet";
import { useEffect, useState } from "react";
import { Tools, useGameToolContext } from "../../../../ContextProvider/GameToolProvider";
import { CircleDrawing } from "../../../../../src/shared/DrawingInterface";
import { Player } from "../../../../../src/shared/Player";
import { useAuthenticatedContext } from "../../../../ContextProvider/useAuthenticatedContext";
import { usePlayers } from "../../../../ContextProvider/PlayersContext/PlayersContext";
import Circle from "./Circle";

/**
 * React Component that displays all lines from a player that are registered with the server.
 * If looking to draw lines look into DrawLine.tsx component.
 */
export default function DisplayCircle({ player }: { player: Player }) {
  const players = usePlayers();
  const toolContext = useGameToolContext();
  const authContext = useAuthenticatedContext();

  const [circles, setCircles] = useState<CircleDrawing[]>(players.getPlayer(player.userId)!.circleDrawing);
  const [color, setColor] = useState<string>(player.color);
  useEffect(() => {
    const setValue = (value: any) => {
      setCircles(value.detail.val);
    };
    const handleColorChange = (val: any) => {
      setColor(val.detail.val);
    };
    window.addEventListener(`update-${player.userId}-color`, handleColorChange);
    window.addEventListener(`update-${player.userId}-circleDrawing`, setValue);
    return () => {
      window.removeEventListener(`update-${player.userId}-circleDrawing`, setValue);
      window.removeEventListener(`update-${player.userId}-color`, handleColorChange);
    };
  }, []);

  const handleRemove = (id: string) => {
    if (authContext.room === null) return;
    switch (toolContext.curTool) {
      case Tools.DELETE:
        authContext.room.send("removeCircle", { playerId: player.userId, id: id });
        break;
      default:
        console.log("Nothing to handle");
    }
  };

  return circles.map((circle: CircleDrawing) => {
    return (
      <Circle
        key={`CircleDraw-${player.userId}-${circle.id}`}
        center={new LatLng(circle!.center.lat, circle!.center.lng)}
        color={color}
        radius={circle!.radius}
        removeCallback={() => handleRemove(circle.id)} />
    );
  })
}
