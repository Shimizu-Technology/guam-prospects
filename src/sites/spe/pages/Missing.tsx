import { missing as copy } from "../copy";
import { useSite } from "../lang";
import { Masthead } from "../parts";
import { SiteLink } from "../SiteLink";
import { Ship } from "../art/Vehicles";

export function Missing() {
  const { t } = useSite();
  return (
    <Masthead
      title={t(copy.title)}
      lead={t(copy.body)}
      action={
        <SiteLink to="" className="spe-button">
          {t(copy.back)}
        </SiteLink>
      }
      art={<Ship cargo={["rice", "soy", "noodles", "seaweed"]} className="spe-afloat" />}
    />
  );
}
