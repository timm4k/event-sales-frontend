import { Link } from "react-router";
import { FoilSurface } from "../../effects/FoilSurface";

export function Wordmark() {
  return (
    <Link className="wordmark" to="/">
      <FoilSurface canvasEnabled={false} className="wordmark-foil" />
      <span className="wordmark-name brand-script">Tiqora</span>
      <span className="wordmark-tagline">it's your time</span>
    </Link>
  );
}
