import { CubeDrawing } from "../../../../../src/shared/DrawingInterface";
import { Player } from "../../../../../src/shared/Player";
import { LatLng } from "leaflet";
import { useEffect, useState } from "react";
import { Tools, useGameToolContext } from "../../../../ContextProvider/GameToolProvider";
import { usePlayers } from "../../../../ContextProvider/PlayersContext/PlayersContext";
import { useAuthenticatedContext } from "../../../../ContextProvider/useAuthenticatedContext";
import Cube from "./Cube";

/**
 * React Component that displays all lines from a player that are registered with the server.
 * If looking to draw lines look into DrawLine.tsx component.
 */
export default function DisplayCube({ player }: { player: Player }) {
  const players = usePlayers();
  const toolContext = useGameToolContext();
  const authContext = useAuthenticatedContext();

  const [cubes, setCubes] = useState<CubeDrawing[]>(players.getPlayer(player.userId)!.cubeDrawing);
  const [color, setColor] = useState<string>(player.color);

  useEffect(() => {
    const setValue = (value: any) => {
      setCubes(value.detail.val);
    };
    const handleColorChange = (val: any) => {
      setColor(val.detail.val);
    };
    window.addEventListener(`update-${player.userId}-color`, handleColorChange);
    window.addEventListener(`update-${player.userId}-cubeDrawing`, setValue);
    return () => {
      window.removeEventListener(`update-${player.userId}-cubeDrawing`, setValue);
      window.removeEventListener(`update-${player.userId}-color`, handleColorChange);
    };
  }, []);

  const handleRemove = (id: string) => {
    if (authContext.room === null) return;
    switch (toolContext.curTool) {
      case Tools.DELETE:
        authContext.room.send("removeCube", { playerId: player.userId, id: id });
        break;
      default:
        console.log("Nothing to handle");
    }
  };

  return cubes.map((cube: CubeDrawing) => {
    return (
      <Cube
        key={`CubeDraw-${player.userId}-${cube.id}`}
        center={new LatLng(cube.center.lat, cube.center.lng)}
        color={color}
        radius={cube!.radius}
        removeCallback={() => handleRemove(cube.id)}
      />
    )
  })
}
