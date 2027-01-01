import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listProjects } from "@/services/vendorServicesService";

export const MOST_PROJECTS = 40;
export const MOST_PROJECT_PHOTOS = 16;
export const useProjects = () => useSellerQuery("my-projects", listProjects);
