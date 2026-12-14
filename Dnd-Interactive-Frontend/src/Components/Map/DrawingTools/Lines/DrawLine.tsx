import { Player } from "../../../../../src/shared/Player";
import { LatLng, LeafletMouseEvent } from "leaflet";
import { useEffect, useState } from "react";
import { useMapEvents } from "react-leaflet";
import { DrawingTools, useDrawingGameToolContext } from "../../../../ContextProvider/GameDrawingProvider";
import { useAuthenticatedContext } from "../../../../ContextProvider/useAuthenticatedContext";
import Line from "./Line";

const MAX_POINTS_IN_LINE: number = 3000;
/**
 * This component will handle the drawing of lines and syncronization with the colyseus server.
 * This component should be instantiated once within a interactive react-leaflet map.
 */
export default function DrawLine({ player }: { player: Player }) {
  const authContext = useAuthenticatedContext();
  const drawingToolContext = useDrawingGameToolContext();

  const [current, setCurrentLine] = useState<LatLng[] | null>(null);
  const [color, setColor] = useState<string>(player.color);
  useEffect(() => {
    const handleColorChange = (val: any) => {
      setColor(val.detail.val);
    };
    window.addEventListener(`update-${player.userId}-color`, handleColorChange);
    return () => {
      window.removeEventListener(`update-${player.userId}-color`, handleColorChange);
    };
  }, []);

  useMapEvents({
    mousedown: (e: LeafletMouseEvent) => {
      if (drawingToolContext.curTool !== DrawingTools.FREE) return;

      if (e.originalEvent.button !== 2) return;
      setCurrentLine((prev) => {
        return [e.latlng];
      });
    },
    mousemove: (e: LeafletMouseEvent) => {
      setCurrentLine((prev: LatLng[] | null) => {
        if (prev === null) return null;
        const newLine: LatLng[] = [...prev, e.latlng];
        if (newLine.length <= MAX_POINTS_IN_LINE) {
          return newLine;
        }

        return newLine.slice(newLine.length - MAX_POINTS_IN_LINE);
      });
    },
    mouseup: (e: LeafletMouseEvent) => {
      if (drawingToolContext.curTool !== DrawingTools.FREE) return;

      setCurrentLine((prev) => {
        if (authContext.room === null) return null;
        if (current === null) return null;
        const insert = [...prev!, e.latlng];
        authContext.room.send("addDrawings", { points: insert });
        return null;
      });
    },
    contextmenu: (e) => {
      e.originalEvent.preventDefault();
    },
  });

  return (
    <>
      <Line key={"CurrentLine"} positions={current ?? []} color={color} removeCallback={() => { }} />
    </>
  );
}
