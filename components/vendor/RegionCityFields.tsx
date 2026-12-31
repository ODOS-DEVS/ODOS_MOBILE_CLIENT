import { SelectField } from "@/components/vendor/SelectField";
import { getCitiesForRegion, GHANA_REGIONS, matchGhanaRegion } from "@/utils/ghanaLocations";
import { LONGEST_PLACE, placeNameProblem, tidyPlaceName } from "@/utils/placeName";
import React, { useMemo } from "react";

const REGIONS = GHANA_REGIONS.map((region) => ({ value: region as string, label: region as string }));

const OWN_TOWN = {
  row: "My town isn’t listed",
  label: "Name of your town",
  placeholder: "eg. Agbozume",
  button: "Use this town",
  longest: LONGEST_PLACE,
  tidy: tidyPlaceName,
  problem: placeNameProblem,
};

/** Region, then a town in it. Changing the region clears a town that may not be there. */
export function RegionCityFields({
  region,
  city,
  onChange,
  errors = {},
}: {
  region: string;
  city: string;
  onChange: (next: { region: string; city: string }) => void;
  errors?: { region?: string; city?: string };
}) {
  const cities = useMemo(
    () => (region ? getCitiesForRegion(region, city).map((name) => ({ value: name, label: name })) : []),
    [city, region],
  );
  return (
    <>
      <SelectField
        label="Region"
        value={matchGhanaRegion(region) ?? region}
        placeholder="Choose a region"
        options={REGIONS}
        onChange={(next) => onChange({ region: next, city: next === region ? city : "" })}
        errorMessage={errors.region}
      />
      <SelectField
        label="City or town"
        value={city}
        placeholder={region ? "Choose a city or town" : "Choose a region first"}
        options={cities}
        own={OWN_TOWN}
        disabled={!region}
        onChange={(next) => onChange({ region, city: next })}
        // Without a region this one cannot be answered yet, so only the region is asked for.
        errorMessage={region ? errors.city : undefined}
      />
    </>
  );
}
