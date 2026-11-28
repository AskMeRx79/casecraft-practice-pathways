import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getSpecialty } from "@/lib/specialties";
import { SpecialtyPage } from "@/components/Specialties";

// A specialty's topic cards (Cases › Cardiovascular). Topic case lists keep their own static routes
// (/practicelab/hypertension, /practicelab/lipids), which take precedence over this dynamic segment.
export const Route = createFileRoute("/practicelab/$specialtyId")({
  loader: ({ params }) => { const s = getSpecialty(params.specialtyId); if (!s) throw notFound(); return { id: s.id, name: s.name, blurb: s.blurb }; },
  head: ({ loaderData: s }) => ({ meta: [{ title: `${s?.name ?? "Specialty"} – Cases – Flexylen PracticeLab` }, { name: "description", content: s?.blurb ?? "PracticeLab topics." }] }),
  notFoundComponent: () => <p className="p-6">Specialty not found. <Link to="/practicelab" className="text-primary underline">All specialties</Link></p>,
  component: SpecialtyRoute,
});

function SpecialtyRoute() { const { id } = Route.useLoaderData(); return <SpecialtyPage s={getSpecialty(id)!} />; }
