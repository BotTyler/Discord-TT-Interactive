import { UUID } from "crypto";
import { DivIcon, LatLng } from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { HandIndex } from "react-bootstrap-icons";
import { renderToStaticMarkup } from "react-dom/server";
import { Marker } from "react-leaflet";

export default function CursorDisplay(
  {
    position,
    color,
    size,
  }:
    {
      position: LatLng;
      color: string;
      size: number;
    }) {

  const [markerPosition, setPosition] = useState<LatLng>(position);
  const [markerColor, setColor] = useState<string>(color);
  const [markerSize, setMarkerSize] = useState<number>(size);
  const [id, _setId] = useState<UUID>(crypto.randomUUID());


  useEffect(() => {
    setPosition(position);
  }, [position]);
  useEffect(() => {
    setColor(color);
  }, [color]);
  useEffect(() => {
    setMarkerSize(size);
  }, [size]);

  const divIconElement = () => {
    return <HandIndex
      color={markerColor}
      className="pe-none w-100 h-100"
    />
  }
  /*
    <div className="w-100 h-100 position-relative marker-container">
    </div >
  */

  const icon = useMemo(() => new DivIcon({
    html: renderToStaticMarkup(divIconElement()),
    // iconUrl: markerAvatar,
    iconSize: [markerSize, markerSize],
    iconAnchor: [markerSize * 0.4, markerSize * 0.10],
    className: "border-none bg-transparent user-select-none",
  }), [divIconElement]);

  return (
    <Marker
      position={markerPosition}
      icon={icon}
      interactive={false}
      key={`mouseCursor-${id}-marker`}
    />
  )

}
