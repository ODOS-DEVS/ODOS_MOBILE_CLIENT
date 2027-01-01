import type { ServiceBookingType, ServiceLocationMode, ServiceSort } from "@/types/service";

export type ServiceFilters = {
  minPrice: number | null;
  maxPrice: number | null;
  minRating: number | null;
  locationMode: ServiceLocationMode | null;
  bookingType: ServiceBookingType | null;
};

export const NO_FILTERS: ServiceFilters = { minPrice: null, maxPrice: null, minRating: null, locationMode: null, bookingType: null };

export const SERVICE_SORTS: { value: ServiceSort; label: string }[] = [
  { value: "relevance", label: "Most relevant" },
  { value: "rating", label: "Best rated" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "popular", label: "Most booked" },
  { value: "newest", label: "Newest" },
];

type Option = { label: string; patch: Partial<ServiceFilters> };
export type Facet = { id: string; label: string; options: Option[]; reset: Partial<ServiceFilters> };

/** One choice in each, because the API takes one value for each. */
export const FACETS: Facet[] = [
  {
    id: "price",
    label: "Price",
    reset: { minPrice: null, maxPrice: null },
    options: [
      { label: "Under GH₵200", patch: { minPrice: null, maxPrice: 200 } },
      { label: "GH₵200 to 500", patch: { minPrice: 200, maxPrice: 500 } },
      { label: "GH₵500 to 1,500", patch: { minPrice: 500, maxPrice: 1500 } },
      { label: "GH₵1,500 and up", patch: { minPrice: 1500, maxPrice: null } },
    ],
  },
  {
    id: "rating",
    label: "Rating",
    reset: { minRating: null },
    options: [4.5, 4, 3.5].map((rating) => ({ label: `${rating} stars and up`, patch: { minRating: rating } })),
  },
  {
    id: "where",
    label: "Location",
    reset: { locationMode: null },
    options: [
      { label: "Comes to you", patch: { locationMode: "customer" } },
      { label: "At their place", patch: { locationMode: "provider" } },
      { label: "Online", patch: { locationMode: "remote" } },
    ],
  },
  {
    id: "booking",
    label: "Booking",
    reset: { bookingType: null },
    options: [
      { label: "Instant booking", patch: { bookingType: "instant" } },
      { label: "Request to book", patch: { bookingType: "request" } },
      { label: "Get a quote", patch: { bookingType: "quote" } },
      { label: "Talk first", patch: { bookingType: "consultation" } },
    ],
  },
];

export const isChosen = (filters: ServiceFilters, facet: Facet, option: Option) =>
  (Object.keys(facet.reset) as (keyof ServiceFilters)[]).every((key) => filters[key] === (option.patch[key] ?? null));

export const chosenOption = (filters: ServiceFilters, facet: Facet) =>
  facet.options.find((option) => isChosen(filters, facet, option)) ?? null;

export const toggleOption = (filters: ServiceFilters, facet: Facet, option: Option): ServiceFilters =>
  isChosen(filters, facet, option) ? { ...filters, ...facet.reset } : { ...filters, ...facet.reset, ...option.patch };

export const countFilters = (filters: ServiceFilters) => FACETS.filter((facet) => chosenOption(filters, facet)).length;
