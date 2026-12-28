import { useCallback, useEffect, useState } from "react";
import { Player } from "../../../../shared/Player";
import { LatLng } from "leaflet";
import CursorDisplay from "./CursorDisplay";
import { useAuthenticatedContext } from "../../../../ContextProvider/useAuthenticatedContext";

export default function MouseDisplay({ player }: { player: Player }) {
  const authContext = useAuthenticatedContext();

  const [id, _setId] = useState<string>(player.userId);
  const [mousePosition, setMousePosition] = useState<LatLng>(new LatLng(player.position.lat, player.position.lng));
  const [color, setColor] = useState<string>(player.color);
  const [isConnected, setConnected] = useState<boolean>(player.isConnected);

  const isAuthenticatedUser = useCallback(() => {
    if (authContext === null) return false;
    return authContext.user.id === player.userId;
  }, [authContext]);

  useEffect(() => {
    if (isAuthenticatedUser()) return;

    const handleMousePositionChange = (value: any) => {
      setMousePosition(value.detail.val);
    }

    const handleColorChange = (value: any) => {
      setColor(value.detail.val);
    }

    const handleConnected = (value: any) => {
      setConnected(value.detail.val);
    }

    window.addEventListener(`update-${id}-mousePosition`, handleMousePositionChange);
    window.addEventListener(`update-${id}-color`, handleColorChange);
    window.addEventListener(`update-${id}-isConnected`, handleConnected);
    return () => {
      window.removeEventListener(`update-${id}-mousePosition`, handleMousePositionChange);
      window.removeEventListener(`update-${id}-color`, handleColorChange);
      window.removeEventListener(`update-${id}-isConnected`, handleConnected);
    }

  }, [player]);

  return !isAuthenticatedUser() && isConnected ? <CursorDisplay position={mousePosition} color={color} size={23} /> : <></>;
}
