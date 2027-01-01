import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getMyService, getWeek, listDaysOff, listMenu, listServicePhotos } from "@/services/vendorServicesService";

/** One listing and its parts, shared by the pages that change them. */
export const useListing = (id: string) => useSellerQuery(id ? `my-service:${id}` : null, (token) => getMyService(token, id));
export const useListingMenu = (id: string) => useSellerQuery(id ? `my-service-menu:${id}` : null, (token) => listMenu(token, id));
export const useListingPhotos = (id: string) => useSellerQuery(id ? `my-service-photos:${id}` : null, (token) => listServicePhotos(token, id));
export const useListingWeek = (id: string) => useSellerQuery(id ? `my-service-week:${id}` : null, (token) => getWeek(token, id));
export const useDaysOff = (id: string) => useSellerQuery(id ? `my-service-days-off:${id}` : null, (token) => listDaysOff(token, id));
