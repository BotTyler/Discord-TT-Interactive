import { LatLng, LeafletMouseEvent } from "leaflet";
import { useMapEvents } from "react-leaflet";
import { useAuthenticatedContext } from "../../../ContextProvider/useAuthenticatedContext";
import useDebounced from "../../../Util/useDebounced";
import { useEffect, useState } from "react";
import { useGameState } from "../../../ContextProvider/GameStateContext/GameStateProvider";
import { usePlayers } from "../../../ContextProvider/PlayersContext/PlayersContext";
import { Player } from "../../../shared/Player";
import CursorDisplay from "../PlayableMarkers/Mouse/CursorDisplay";

export default function MouseTracker(_params: any) {
  const authContext = useAuthenticatedContext();
  const mapContext = useGameState();
  const playerContext = usePlayers();

  const [mousePosition, setMousePosition] = useState<LatLng>(new LatLng(0, 0));
  const [color, setColor] = useState<string>("#fff");
  const [iconSize, setIconsize] = useState<number>(mapContext.getIconHeight());
  const [oob, setOob] = useState<boolean>(false);

  const debouceMouseMovementUpdate = useDebounced((pos: LatLng): void => {
    if (authContext === null || authContext.room === null) {
      console.error("Wha, how dis possible");
      return;
    }

    authContext.room.send("updatePlayerMousePosition", { pos: pos })
  }, 5);
  useMapEvents({
    mousemove: (e: LeafletMouseEvent) => {
      setMousePosition(e.latlng);
      setOob(false);
      debouceMouseMovementUpdate(e.latlng);
    },
    mouseout: (e: LeafletMouseEvent) => {
      setOob(true);
    },
  })

  useEffect(() => {

    if (authContext === null || playerContext === null) {
      console.error("No auth context provided");
      return;
    }

    const authPlayer: Player | null = playerContext.getPlayer(authContext.user.id) ?? null;
    if (authPlayer === null) {
      console.error("Player is not on the list");
      return;
    }

    // Set the default value since we have to find the player after the properties have been set.
    setColor(authPlayer.color);

    const handleColorChange = (value: any) => {
      setColor(value.detail.val);
    }

    const handleIconSizeChange = (value: any) => {
      setIconsize(value.detail.value);
    }

    window.addEventListener(`update-${authPlayer.userId}-color`, handleColorChange);
    window.addEventListener(`IconHeightChanged`, handleIconSizeChange);
    return () => {
      window.removeEventListener(`update-${authPlayer.userId}-color`, handleColorChange);
      window.removeEventListener(`IconHeightChanged`, handleIconSizeChange);
    }
  }, [authContext]);

  return oob ? <></> : <CursorDisplay position={mousePosition} color={color} size={iconSize} />;
}
