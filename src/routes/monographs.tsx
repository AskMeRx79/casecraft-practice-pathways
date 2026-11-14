import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route=createFileRoute("/monographs")({component:()=> <Outlet/>});
