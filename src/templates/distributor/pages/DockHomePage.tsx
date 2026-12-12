import { useDistributor } from "../context";
import { DeliveryRoute } from "../components/DeliveryRoute";
import { BrandStrip, CounterBand, DoorsBand, TeamBand, ZoneIndexBand } from "../components/DockSections";

/** The `search-dock` home: the counter over the warehouse photo, then the sections the site lists. */
export function DockHomePage() {
  const { site } = useDistributor();
  return (
    <div>
      {(site.homeSections ?? []).map((id) => {
        switch (id) {
          case "counter":
            return <CounterBand key={id} />;
          case "zones":
            return <ZoneIndexBand key={id} />;
          case "doors":
            return <DoorsBand key={id} />;
          case "route":
            return site.deliveryRoute ? <DeliveryRoute key={id} config={site.deliveryRoute} /> : null;
          case "team":
            return <TeamBand key={id} />;
          case "brands":
            return <BrandStrip key={id} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
